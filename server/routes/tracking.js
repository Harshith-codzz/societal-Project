const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

// Matches GP- followed by 6 uppercase alphanumeric characters
const TICKET_ID_REGEX = /^GP-[A-Z0-9]{6}$/;

/**
 * GET /api/track/:ticketId
 * Public endpoint to track a complaint by Ticket ID.
 * NEVER returns citizen_name or citizen_phone.
 */
router.get('/track/:ticketId', async (req, res, next) => {
  const ticketId = String(req.params.ticketId || '').trim().toUpperCase();

  if (!TICKET_ID_REGEX.test(ticketId)) {
    return res.status(400).json({ error: 'Invalid Ticket ID format. Expected GP-XXXXXX.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT c.id,
              c.ticket_id,
              c.category,
              c.description,
              c.image_path,
              c.status,
              c.created_at,
              c.verification_photo,
              c.verification_remark,
              c.verified_at,
              v.name AS village_name,
              v.name_kn AS village_name_kn,
              v.name_hi AS village_name_hi,
              g.name AS gram_name,
              g.name_kn AS gram_name_kn,
              g.name_hi AS gram_name_hi,
              t.name AS taluk_name,
              t.name_kn AS taluk_name_kn,
              t.name_hi AS taluk_name_hi
       FROM complaints c
       JOIN villages v ON v.id = c.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       WHERE c.ticket_id = ?
       LIMIT 1`,
      [ticketId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Ticket not found.' });
    }

    const ticket = rows[0];

    const [historyRows] = await pool.execute(
      `SELECT status, remark, actor_role, created_at
       FROM complaint_history
       WHERE complaint_id = ?
       ORDER BY created_at ASC, id ASC`,
      [ticket.id]
    );

    const payload = {
      ticket_id: ticket.ticket_id,
      category: ticket.category,
      description: ticket.description,
      image_path: ticket.image_path,
      village_name: ticket.village_name,
      village_name_kn: ticket.village_name_kn,
      village_name_hi: ticket.village_name_hi,
      gram_name: ticket.gram_name,
      gram_name_kn: ticket.gram_name_kn,
      gram_name_hi: ticket.gram_name_hi,
      taluk_name: ticket.taluk_name,
      taluk_name_kn: ticket.taluk_name_kn,
      taluk_name_hi: ticket.taluk_name_hi,
      status: ticket.status,
      created_at: ticket.created_at,
      timeline: historyRows,
    };

    if (ticket.status === 'resolved') {
      payload.verification_photo = ticket.verification_photo;
      payload.verification_remark = ticket.verification_remark;
      payload.verified_at = ticket.verified_at;
    }

    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
