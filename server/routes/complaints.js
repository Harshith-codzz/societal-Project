const fs = require('fs');
const express = require('express');
const rateLimit = require('express-rate-limit');
const { pool } = require('../config/db');
const { uploadSinglePhoto } = require('../middleware/upload');
const { generateUniqueTicketId } = require('../services/ticketId');

const router = express.Router();

const ALLOWED_CATEGORIES = ['water', 'roads', 'electricity', 'sanitation', 'other'];
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

// Rate limit complaint submissions to prevent spam
const complaintLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many complaints submitted from this device. Please try again later.' },
});

/**
 * Deletes an uploaded file if validation or DB insert fails.
 */
function cleanupUploadedFile(file) {
  if (file && file.path) {
    fs.unlink(file.path, () => {});
  }
}

/**
 * POST /api/complaints
 * Accepts multipart/form-data:
 * - village_id (required, existing village)
 * - category (water|roads|electricity|sanitation|other)
 * - description (10..1000 chars)
 * - citizen_name (2..100 chars)
 * - citizen_phone (10-digit Indian mobile starting with 6, 7, 8, or 9)
 * - photo (optional JPG/PNG, max 5 MB)
 *
 * Returns { ticket_id } only.
 */
router.post('/complaints', complaintLimiter, uploadSinglePhoto('photo'), async (req, res, next) => {
  const villageId = Number(req.body.village_id);
  const category = String(req.body.category || '').trim();
  const description = String(req.body.description || '').trim();
  const citizenName = String(req.body.citizen_name || '').trim();
  const citizenPhone = String(req.body.citizen_phone || '').trim();

  // Server-side validation
  const errors = {};
  if (!Number.isInteger(villageId) || villageId <= 0) {
    errors.village_id = 'Please select a valid village.';
  }
  if (!ALLOWED_CATEGORIES.includes(category)) {
    errors.category = 'Please choose a valid category.';
  }
  if (description.length < 10 || description.length > 1000) {
    errors.description = 'Description must be between 10 and 1000 characters.';
  }
  if (citizenName.length < 2 || citizenName.length > 100) {
    errors.citizen_name = 'Name must be between 2 and 100 characters.';
  }
  if (!INDIAN_MOBILE_REGEX.test(citizenPhone)) {
    errors.citizen_phone = 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.';
  }

  if (Object.keys(errors).length > 0) {
    cleanupUploadedFile(req.file);
    return res.status(400).json({
      error: Object.values(errors)[0],
      errors,
    });
  }

  const imagePath = req.file ? `/uploads/${req.file.filename}` : null;
  let connection;

  try {
    connection = await pool.getConnection();

    // Verify village exists
    const [villageRows] = await connection.execute(
      'SELECT id FROM villages WHERE id = ? LIMIT 1',
      [villageId]
    );
    if (villageRows.length === 0) {
      cleanupUploadedFile(req.file);
      return res.status(400).json({
        error: 'Selected village does not exist.',
        errors: { village_id: 'Selected village does not exist.' },
      });
    }

    await connection.beginTransaction();

    const ticketId = await generateUniqueTicketId(connection);

    const [insertResult] = await connection.execute(
      `INSERT INTO complaints
        (ticket_id, category, description, image_path, village_id, citizen_name, citizen_phone, status)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'submitted')`,
      [ticketId, category, description, imagePath, villageId, citizenName, citizenPhone]
    );

    await connection.execute(
      `INSERT INTO complaint_history
        (complaint_id, status, remark, actor_role, actor_id)
       VALUES (?, 'submitted', NULL, 'citizen', NULL)`,
      [insertResult.insertId]
    );

    await connection.commit();

    return res.status(201).json({ ticket_id: ticketId });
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
