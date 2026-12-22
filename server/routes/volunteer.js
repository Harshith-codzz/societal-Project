const fs = require('fs');
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { pool } = require('../config/db');
const { requireVolunteer } = require('../middleware/roles');
const { uploadSinglePhoto } = require('../middleware/upload');
const { canTransition } = require('../services/statusRules');

const router = express.Router();

const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const PIN_REGEX = /^\d{4,6}$/;

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

function cleanupUploadedFile(file) {
  if (file && file.path) {
    fs.unlink(file.path, () => {});
  }
}

/**
 * POST /api/volunteer/login
 * Authenticates an active volunteer using phone + PIN (bcrypt) and returns a signed JWT.
 */
router.post('/login', loginLimiter, async (req, res, next) => {
  const phone = String(req.body.phone || '').trim();
  const pin = String(req.body.pin || '').trim();

  if (!INDIAN_MOBILE_REGEX.test(phone) || !PIN_REGEX.test(pin)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit phone number and 4 to 6 digit PIN.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT v.id, v.name, v.phone, v.village_id, v.pin_hash, v.is_active,
              vil.name AS village_name
       FROM volunteers v
       JOIN villages vil ON vil.id = v.village_id
       WHERE v.phone = ?
       LIMIT 1`,
      [phone]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid phone number or PIN.' });
    }

    const volunteer = rows[0];
    if (!volunteer.is_active) {
      return res.status(403).json({ error: 'Your volunteer account is deactivated. Contact the panchayat office.' });
    }

    const match = await bcrypt.compare(pin, volunteer.pin_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid phone number or PIN.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      {
        id: volunteer.id,
        name: volunteer.name,
        phone: volunteer.phone,
        village_id: volunteer.village_id,
        village_name: volunteer.village_name,
        role: 'volunteer',
      },
      secret,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: {
        id: volunteer.id,
        name: volunteer.name,
        phone: volunteer.phone,
        village_id: volunteer.village_id,
        village_name: volunteer.village_name,
        role: 'volunteer',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Protect all routes below with volunteer role check
router.use(requireVolunteer);

/**
 * GET /api/volunteer/tickets
 * Lists awaiting_verification tickets in the volunteer's own village only,
 * excluding tickets filed with the volunteer's own phone number.
 * Never returns citizen_name or citizen_phone.
 */
router.get('/tickets', async (req, res, next) => {
  try {
    const [volRows] = await pool.execute(
      'SELECT id, village_id, phone, is_active FROM volunteers WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (volRows.length === 0 || !volRows[0].is_active) {
      return res.status(403).json({ error: 'Volunteer account is not active.' });
    }

    const volunteer = volRows[0];
    const [rows] = await pool.execute(
      `SELECT c.id,
              c.ticket_id,
              c.category,
              c.description,
              c.image_path,
              c.status,
              c.created_at,
              c.fixed_at,
              c.reopen_count,
              vil.name AS village_name,
              g.name   AS gram_name,
              t.name   AS taluk_name
       FROM complaints c
       JOIN villages vil ON vil.id = c.village_id
       JOIN grams g      ON g.id = vil.gram_id
       JOIN taluks t     ON t.id = g.taluk_id
       WHERE c.village_id = ?
         AND c.status = 'awaiting_verification'
         AND c.citizen_phone <> ?
       ORDER BY c.fixed_at ASC, c.created_at ASC`,
      [volunteer.village_id, volunteer.phone]
    );

    return res.json({ tickets: rows });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/volunteer/tickets/:id/verify
 * Multipart form: result ('fixed'|'not_fixed'), required site photo (JPG/PNG, 5 MB), optional remark.
 * Enforces awaiting_verification status, same-village rule, and conflict-of-interest rule.
 */
router.post('/tickets/:id/verify', uploadSinglePhoto('photo'), async (req, res, next) => {
  const ticketNumericId = Number(req.params.id);
  const result = String(req.body.result || '').trim();
  const remark = req.body.remark !== undefined ? String(req.body.remark).trim() : null;

  if (!Number.isInteger(ticketNumericId) || ticketNumericId <= 0) {
    cleanupUploadedFile(req.file);
    return res.status(400).json({ error: 'Invalid ticket ID.' });
  }
  if (result !== 'fixed' && result !== 'not_fixed') {
    cleanupUploadedFile(req.file);
    return res.status(400).json({ error: 'Verification result must be "fixed" or "not_fixed".' });
  }
  if (!req.file) {
    return res.status(400).json({ error: 'A site verification photo (JPG or PNG) is required.' });
  }
  if (remark && remark.length > 500) {
    cleanupUploadedFile(req.file);
    return res.status(400).json({ error: 'Remark must be 500 characters or fewer.' });
  }

  let connection;
  try {
    connection = await pool.getConnection();

    const [volRows] = await connection.execute(
      'SELECT id, village_id, phone, is_active FROM volunteers WHERE id = ? LIMIT 1',
      [req.user.id]
    );
    if (volRows.length === 0 || !volRows[0].is_active) {
      cleanupUploadedFile(req.file);
      return res.status(403).json({ error: 'Volunteer account is not active.' });
    }
    const volunteer = volRows[0];

    await connection.beginTransaction();

    const [ticketRows] = await connection.execute(
      'SELECT id, ticket_id, village_id, citizen_phone, status FROM complaints WHERE id = ? FOR UPDATE',
      [ticketNumericId]
    );

    if (ticketRows.length === 0) {
      await connection.rollback();
      cleanupUploadedFile(req.file);
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const ticket = ticketRows[0];

    if (ticket.status !== 'awaiting_verification') {
      await connection.rollback();
      cleanupUploadedFile(req.file);
      return res.status(400).json({ error: 'Only tickets awaiting verification can be verified.' });
    }

    if (ticket.village_id !== volunteer.village_id) {
      await connection.rollback();
      cleanupUploadedFile(req.file);
      return res.status(403).json({ error: 'You can only verify tickets in your assigned village.' });
    }

    if (ticket.citizen_phone === volunteer.phone) {
      await connection.rollback();
      cleanupUploadedFile(req.file);
      return res.status(403).json({
        error: 'Conflict of interest: you cannot verify a ticket filed with your own phone number.',
      });
    }

    const nextStatus = result === 'fixed' ? 'resolved' : 'reopened';
    if (!canTransition(ticket.status, nextStatus, 'volunteer')) {
      await connection.rollback();
      cleanupUploadedFile(req.file);
      return res.status(400).json({ error: 'Invalid status transition.' });
    }

    const photoPath = `/uploads/${req.file.filename}`;
    const reopenIncrement = nextStatus === 'reopened' ? 1 : 0;

    await connection.execute(
      `UPDATE complaints
       SET status = ?,
           reopen_count = reopen_count + ?,
           verified_by = ?,
           verification_photo = ?,
           verification_remark = ?,
           verified_at = NOW()
       WHERE id = ?`,
      [nextStatus, reopenIncrement, volunteer.id, photoPath, remark || null, ticket.id]
    );

    await connection.execute(
      `INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id)
       VALUES (?, ?, ?, 'volunteer', ?)`,
      [ticket.id, nextStatus, remark || null, volunteer.id]
    );

    await connection.commit();
    return res.json({
      ok: true,
      id: ticket.id,
      ticket_id: ticket.ticket_id,
      status: nextStatus,
    });
  } catch (err) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    cleanupUploadedFile(req.file);
    return next(err);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

module.exports = router;
