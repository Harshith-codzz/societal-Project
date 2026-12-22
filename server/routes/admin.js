const express = require('express');
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const rateLimit = require('express-rate-limit');
const { pool } = require('../config/db');
const { requireAdmin } = require('../middleware/roles');
const { uploadSinglePhoto } = require('../middleware/upload');
const { canTransition } = require('../services/statusRules');

const router = express.Router();

const ALLOWED_CATEGORIES = ['water', 'roads', 'electricity', 'sanitation', 'other'];
const ALLOWED_STATUSES = [
  'submitted',
  'in_progress',
  'awaiting_verification',
  'resolved',
  'reopened',
];

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please try again in 15 minutes.' },
});

/**
 * POST /api/admin/login
 * Authenticates an admin using username + password (bcrypt) and returns a signed JWT.
 */
router.post('/login', loginLimiter, async (req, res, next) => {
  const username = String(req.body.username || '').trim();
  const password = String(req.body.password || '');

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required.' });
  }

  try {
    const [rows] = await pool.execute(
      'SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1',
      [username]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const admin = rows[0];
    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Invalid username or password.' });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }

    const token = jwt.sign(
      { id: admin.id, username: admin.username, role: 'admin' },
      secret,
      { expiresIn: '8h' }
    );

    return res.json({
      token,
      user: {
        id: admin.id,
        username: admin.username,
        role: 'admin',
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Protect all routes below with admin role check
router.use(requireAdmin);

/**
 * GET /api/admin/complaints
 * Supports filters: taluk_id, village_id, category, status, search (ticket_id), page, limit.
 * Includes overdue flag (> 7 days in awaiting_verification) and reopen_count.
 */
router.get('/complaints', async (req, res, next) => {
  const talukId = req.query.taluk_id ? Number(req.query.taluk_id) : null;
  const villageId = req.query.village_id ? Number(req.query.village_id) : null;
  const category = req.query.category ? String(req.query.category).trim() : '';
  const status = req.query.status ? String(req.query.status).trim() : '';
  const search = req.query.search ? String(req.query.search).trim().toUpperCase() : '';

  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
  const offset = (page - 1) * limit;

  const whereClauses = [];
  const params = [];

  if (talukId && Number.isInteger(talukId) && talukId > 0) {
    whereClauses.push('t.id = ?');
    params.push(talukId);
  }
  if (villageId && Number.isInteger(villageId) && villageId > 0) {
    whereClauses.push('c.village_id = ?');
    params.push(villageId);
  }
  if (category && ALLOWED_CATEGORIES.includes(category)) {
    whereClauses.push('c.category = ?');
    params.push(category);
  }
  if (status && ALLOWED_STATUSES.includes(status)) {
    whereClauses.push('c.status = ?');
    params.push(status);
  }
  if (search) {
    whereClauses.push('c.ticket_id LIKE ?');
    params.push(`%${search}%`);
  }

  const whereSql = whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

  try {
    // Overall status counts for the summary row
    const [countRows] = await pool.execute(
      'SELECT status, COUNT(*) AS cnt FROM complaints GROUP BY status'
    );
    const counts = {
      total: 0,
      submitted: 0,
      in_progress: 0,
      awaiting_verification: 0,
      resolved: 0,
      reopened: 0,
    };
    for (const row of countRows) {
      counts[row.status] = Number(row.cnt);
      counts.total += Number(row.cnt);
    }

    // Filtered total for pagination
    const [totalRows] = await pool.execute(
      `SELECT COUNT(*) AS total
       FROM complaints c
       JOIN villages v ON v.id = c.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       ${whereSql}`,
      params
    );
    const filteredTotal = Number(totalRows[0].total);
    const totalPages = Math.max(1, Math.ceil(filteredTotal / limit));

    // Note: LIMIT and OFFSET passed as integers in query string after strict sanitization above
    const [rows] = await pool.execute(
      `SELECT c.id,
              c.ticket_id,
              c.category,
              c.status,
              c.created_at,
              c.updated_at,
              c.fixed_at,
              c.reopen_count,
              v.name AS village_name,
              g.name AS gram_name,
              t.name AS taluk_name,
              CASE
                WHEN c.status = 'awaiting_verification'
                 AND c.fixed_at IS NOT NULL
                 AND c.fixed_at < NOW() - INTERVAL 7 DAY
                THEN 1 ELSE 0
              END AS is_overdue
       FROM complaints c
       JOIN villages v ON v.id = c.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       ${whereSql}
       ORDER BY c.created_at DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    return res.json({
      complaints: rows.map((r) => ({ ...r, is_overdue: Boolean(r.is_overdue) })),
      counts,
      pagination: {
        page,
        limit,
        total: filteredTotal,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/admin/complaints/:id
 * Returns full ticket details (including citizen_name and citizen_phone) + timeline.
 */
router.get('/complaints/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid complaint ID.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT c.*,
              v.name AS village_name,
              g.name AS gram_name,
              t.name AS taluk_name,
              CASE
                WHEN c.status = 'awaiting_verification'
                 AND c.fixed_at IS NOT NULL
                 AND c.fixed_at < NOW() - INTERVAL 7 DAY
                THEN 1 ELSE 0
              END AS is_overdue
       FROM complaints c
       JOIN villages v ON v.id = c.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       WHERE c.id = ?
       LIMIT 1`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const complaint = rows[0];
    const [timeline] = await pool.execute(
      `SELECT status, remark, actor_role, actor_id, created_at
       FROM complaint_history
       WHERE complaint_id = ?
       ORDER BY created_at ASC, id ASC`,
      [id]
    );

    return res.json({
      ...complaint,
      is_overdue: Boolean(complaint.is_overdue),
      timeline,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/complaints/:id/status
 * Transitions complaint status per statusRules.js (admin can never set resolved or reopened).
 */
router.patch('/complaints/:id/status', async (req, res, next) => {
  const id = Number(req.params.id);
  const nextStatus = String(req.body.status || '').trim();
  const remark = req.body.remark !== undefined ? String(req.body.remark).trim() : null;

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid complaint ID.' });
  }
  if (!ALLOWED_STATUSES.includes(nextStatus)) {
    return res.status(400).json({ error: 'Invalid status value.' });
  }
  if (remark && remark.length > 500) {
    return res.status(400).json({ error: 'Remark must be 500 characters or fewer.' });
  }

  // Explicit guard: admin can never set resolved or reopened
  if (nextStatus === 'resolved' || nextStatus === 'reopened') {
    return res.status(403).json({
      error: 'Only a volunteer verification can move a ticket to Resolved or Reopened.',
    });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [rows] = await connection.execute(
      'SELECT id, status FROM complaints WHERE id = ? FOR UPDATE',
      [id]
    );

    if (rows.length === 0) {
      await connection.rollback();
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const currentStatus = rows[0].status;
    if (!canTransition(currentStatus, nextStatus, 'admin')) {
      await connection.rollback();
      return res.status(400).json({
        error: `Admin cannot change status from "${currentStatus}" to "${nextStatus}".`,
      });
    }

    if (nextStatus === 'awaiting_verification') {
      await connection.execute(
        'UPDATE complaints SET status = ?, fixed_at = NOW() WHERE id = ?',
        [nextStatus, id]
      );
    } else {
      await connection.execute(
        'UPDATE complaints SET status = ? WHERE id = ?',
        [nextStatus, id]
      );
    }

    await connection.execute(
      `INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id)
       VALUES (?, ?, ?, 'admin', ?)`,
      [id, nextStatus, remark || null, req.user.id]
    );

    await connection.commit();
    return res.json({ ok: true, id, status: nextStatus });
  } catch (err) {
    if (connection) {
      await connection.rollback().catch(() => {});
    }
    return next(err);
  } finally {
    if (connection) {
      connection.release();
    }
  }
});

// ---------- M5: Admin Volunteer Management ----------
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;
const PIN_REGEX = /^\d{4,6}$/;

/**
 * GET /api/admin/volunteers
 * Lists all volunteers with their village, gram, and taluk names (never pin_hash).
 */
router.get('/volunteers', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT v.id, v.name, v.phone, v.village_id, v.is_active, v.created_at,
              vil.name AS village_name, g.name AS gram_name, t.name AS taluk_name
       FROM volunteers v
       JOIN villages vil ON vil.id = v.village_id
       JOIN grams g      ON g.id = vil.gram_id
       JOIN taluks t     ON t.id = g.taluk_id
       ORDER BY v.created_at DESC`
    );
    return res.json({
      volunteers: rows.map((r) => ({ ...r, is_active: Boolean(r.is_active) })),
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * POST /api/admin/volunteers
 * Creates a new volunteer with a bcrypt-hashed 4-6 digit PIN.
 */
router.post('/volunteers', async (req, res, next) => {
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const villageId = Number(req.body.village_id);
  const pin = String(req.body.pin || '').trim();

  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
  }
  if (!INDIAN_MOBILE_REGEX.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.' });
  }
  if (!Number.isInteger(villageId) || villageId <= 0) {
    return res.status(400).json({ error: 'Please select a valid village.' });
  }
  if (!PIN_REGEX.test(pin)) {
    return res.status(400).json({ error: 'PIN must be 4 to 6 digits.' });
  }

  try {
    const [vilRows] = await pool.execute('SELECT id FROM villages WHERE id = ? LIMIT 1', [villageId]);
    if (vilRows.length === 0) {
      return res.status(400).json({ error: 'Selected village does not exist.' });
    }

    const [dupRows] = await pool.execute('SELECT id FROM volunteers WHERE phone = ? LIMIT 1', [phone]);
    if (dupRows.length > 0) {
      return res.status(409).json({ error: 'A volunteer with this phone number already exists.' });
    }

    const pinHash = await bcrypt.hash(pin, 10);
    const [result] = await pool.execute(
      'INSERT INTO volunteers (name, phone, village_id, pin_hash, is_active) VALUES (?, ?, ?, ?, 1)',
      [name, phone, villageId, pinHash]
    );

    return res.status(201).json({
      id: result.insertId,
      name,
      phone,
      village_id: villageId,
      is_active: true,
    });
  } catch (err) {
    return next(err);
  }
});

/**
 * PUT /api/admin/volunteers/:id
 * Updates a volunteer's name, phone, and village_id.
 */
router.put('/volunteers/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  const name = String(req.body.name || '').trim();
  const phone = String(req.body.phone || '').trim();
  const villageId = Number(req.body.village_id);

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid volunteer ID.' });
  }
  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({ error: 'Name must be between 2 and 100 characters.' });
  }
  if (!INDIAN_MOBILE_REGEX.test(phone)) {
    return res.status(400).json({ error: 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.' });
  }
  if (!Number.isInteger(villageId) || villageId <= 0) {
    return res.status(400).json({ error: 'Please select a valid village.' });
  }

  try {
    const [vilRows] = await pool.execute('SELECT id FROM villages WHERE id = ? LIMIT 1', [villageId]);
    if (vilRows.length === 0) {
      return res.status(400).json({ error: 'Selected village does not exist.' });
    }

    const [dupRows] = await pool.execute(
      'SELECT id FROM volunteers WHERE phone = ? AND id <> ? LIMIT 1',
      [phone, id]
    );
    if (dupRows.length > 0) {
      return res.status(409).json({ error: 'Another volunteer already uses this phone number.' });
    }

    const [result] = await pool.execute(
      'UPDATE volunteers SET name = ?, phone = ?, village_id = ? WHERE id = ?',
      [name, phone, villageId, id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Volunteer not found.' });
    }

    return res.json({ ok: true, id, name, phone, village_id: villageId });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/volunteers/:id/pin
 * Resets a volunteer's PIN (4 to 6 digits, hashed with bcrypt).
 */
router.patch('/volunteers/:id/pin', async (req, res, next) => {
  const id = Number(req.params.id);
  const pin = String(req.body.pin || '').trim();

  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid volunteer ID.' });
  }
  if (!PIN_REGEX.test(pin)) {
    return res.status(400).json({ error: 'PIN must be 4 to 6 digits.' });
  }

  try {
    const pinHash = await bcrypt.hash(pin, 10);
    const [result] = await pool.execute(
      'UPDATE volunteers SET pin_hash = ? WHERE id = ?',
      [pinHash, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Volunteer not found.' });
    }
    return res.json({ ok: true, id });
  } catch (err) {
    return next(err);
  }
});

/**
 * PATCH /api/admin/volunteers/:id/active
 * Activates or deactivates a volunteer.
 */
router.patch('/volunteers/:id/active', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid volunteer ID.' });
  }
  const isActive = req.body.is_active ? 1 : 0;

  try {
    const [result] = await pool.execute(
      'UPDATE volunteers SET is_active = ? WHERE id = ?',
      [isActive, id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Volunteer not found.' });
    }
    return res.json({ ok: true, id, is_active: Boolean(isActive) });
  } catch (err) {
    return next(err);
  }
});

/**
 * DELETE /api/admin/volunteers/:id
 * Deletes a volunteer (returns 409 if they have verified complaints).
 */
router.delete('/volunteers/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid volunteer ID.' });
  }

  try {
    const [result] = await pool.execute('DELETE FROM volunteers WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Volunteer not found.' });
    }
    return res.json({ ok: true, id });
  } catch (err) {
    if (err.code === 'ER_ROW_IS_REFERENCED_2') {
      return res.status(409).json({
        error: 'Cannot delete this volunteer because they have verification history. Deactivate them instead.',
      });
    }
    return next(err);
  }
});

// ---------- M7: Admin News Management ----------
const ALLOWED_NEWS_LEVELS = ['district', 'taluk', 'gram', 'village'];
const LEVEL_TABLE_MAP = {
  district: { col: 'district_id', table: 'districts' },
  taluk: { col: 'taluk_id', table: 'taluks' },
  gram: { col: 'gram_id', table: 'grams' },
  village: { col: 'village_id', table: 'villages' },
};

async function validateNewsPayload(body) {
  const title = String(body.title || '').trim();
  const content = String(body.content || '').trim();
  const level = String(body.level || '').trim();

  if (title.length < 3 || title.length > 200) {
    return { error: 'Title must be between 3 and 200 characters.' };
  }
  if (content.length < 10 || content.length > 5000) {
    return { error: 'Content must be between 10 and 5000 characters.' };
  }
  if (!ALLOWED_NEWS_LEVELS.includes(level)) {
    return { error: 'Invalid news level.' };
  }

  const { col, table } = LEVEL_TABLE_MAP[level];
  const placeId = level === 'district' ? Number(body.district_id || 1) : Number(body[col]);

  if (!Number.isInteger(placeId) || placeId <= 0) {
    return { error: `Please select a valid ${level}.` };
  }

  const [placeRows] = await pool.execute(`SELECT id FROM ${table} WHERE id = ? LIMIT 1`, [placeId]);
  if (placeRows.length === 0) {
    return { error: `Selected ${level} does not exist.` };
  }

  return {
    title,
    content,
    level,
    district_id: level === 'district' ? placeId : null,
    taluk_id: level === 'taluk' ? placeId : null,
    gram_id: level === 'gram' ? placeId : null,
    village_id: level === 'village' ? placeId : null,
  };
}

router.post('/news', async (req, res, next) => {
  try {
    const parsed = await validateNewsPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const [result] = await pool.execute(
      `INSERT INTO news (title, content, level, district_id, taluk_id, gram_id, village_id, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parsed.title,
        parsed.content,
        parsed.level,
        parsed.district_id,
        parsed.taluk_id,
        parsed.gram_id,
        parsed.village_id,
        req.user.id,
      ]
    );

    return res.status(201).json({ id: result.insertId, ...parsed });
  } catch (err) {
    return next(err);
  }
});

router.put('/news/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid news ID.' });
  }

  try {
    const parsed = await validateNewsPayload(req.body);
    if (parsed.error) {
      return res.status(400).json({ error: parsed.error });
    }

    const [result] = await pool.execute(
      `UPDATE news
       SET title = ?, content = ?, level = ?, district_id = ?, taluk_id = ?, gram_id = ?, village_id = ?
       WHERE id = ?`,
      [
        parsed.title,
        parsed.content,
        parsed.level,
        parsed.district_id,
        parsed.taluk_id,
        parsed.gram_id,
        parsed.village_id,
        id,
      ]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'News item not found.' });
    }

    return res.json({ ok: true, id, ...parsed });
  } catch (err) {
    return next(err);
  }
});

router.delete('/news/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid news ID.' });
  }

  try {
    const [result] = await pool.execute('DELETE FROM news WHERE id = ?', [id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'News item not found.' });
    }
    return res.json({ ok: true, id });
  } catch (err) {
    return next(err);
  }
});

// ---------- M8: Admin Stories & Achievements Management ----------
const ALLOWED_STORY_TYPES = ['story', 'achievement'];
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function cleanupStoryFile(file) {
  if (file && file.path) {
    fs.unlink(file.path, () => {});
  }
}

function parseStoryPayload(body) {
  const type = String(body.type || '').trim();
  const title = String(body.title || '').trim();
  const personName = String(body.person_name || '').trim();
  const villageId = Number(body.village_id);
  const description = String(body.description || '').trim();
  const scheme = body.scheme ? String(body.scheme).trim() : null;
  const storyDate = String(body.story_date || '').trim();
  const isFeatured =
    body.is_featured === true ||
    body.is_featured === 'true' ||
    body.is_featured === '1' ||
    body.is_featured === 1
      ? 1
      : 0;

  if (!ALLOWED_STORY_TYPES.includes(type)) {
    return { error: 'Type must be "story" or "achievement".' };
  }
  if (title.length < 3 || title.length > 200) {
    return { error: 'Title must be between 3 and 200 characters.' };
  }
  if (personName.length < 2 || personName.length > 100) {
    return { error: 'Person name must be between 2 and 100 characters.' };
  }
  if (!Number.isInteger(villageId) || villageId <= 0) {
    return { error: 'Please select a valid village.' };
  }
  if (description.length < 10 || description.length > 5000) {
    return { error: 'Description must be between 10 and 5000 characters.' };
  }
  if (scheme && scheme.length > 120) {
    return { error: 'Scheme name must be 120 characters or fewer.' };
  }
  if (!DATE_REGEX.test(storyDate)) {
    return { error: 'Story date must be in YYYY-MM-DD format.' };
  }

  return {
    type,
    title,
    person_name: personName,
    village_id: villageId,
    description,
    scheme,
    story_date: storyDate,
    is_featured: isFeatured,
  };
}

router.post('/stories', uploadSinglePhoto('photo'), async (req, res, next) => {
  const parsed = parseStoryPayload(req.body);
  if (parsed.error) {
    cleanupStoryFile(req.file);
    return res.status(400).json({ error: parsed.error });
  }

  const photoPath = req.file ? `/uploads/${req.file.filename}` : null;
  let connection;

  try {
    connection = await pool.getConnection();
    const [vilRows] = await connection.execute(
      'SELECT id FROM villages WHERE id = ? LIMIT 1',
      [parsed.village_id]
    );
    if (vilRows.length === 0) {
      cleanupStoryFile(req.file);
      return res.status(400).json({ error: 'Selected village does not exist.' });
    }

    await connection.beginTransaction();

    if (parsed.is_featured === 1) {
      await connection.execute('UPDATE stories SET is_featured = 0');
    }

    const [result] = await connection.execute(
      `INSERT INTO stories
        (type, title, person_name, village_id, description, scheme, photo_path, story_date, is_featured, created_by)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        parsed.type,
        parsed.title,
        parsed.person_name,
        parsed.village_id,
        parsed.description,
        parsed.scheme,
        photoPath,
        parsed.story_date,
        parsed.is_featured,
        req.user.id,
      ]
    );

    await connection.commit();
    return res.status(201).json({ id: result.insertId, ...parsed, photo_path: photoPath });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    cleanupStoryFile(req.file);
    return next(err);
  } finally {
    if (connection) connection.release();
  }
});

router.put('/stories/:id', uploadSinglePhoto('photo'), async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    cleanupStoryFile(req.file);
    return res.status(400).json({ error: 'Invalid story ID.' });
  }

  const parsed = parseStoryPayload(req.body);
  if (parsed.error) {
    cleanupStoryFile(req.file);
    return res.status(400).json({ error: parsed.error });
  }

  let connection;
  try {
    connection = await pool.getConnection();
    const [vilRows] = await connection.execute(
      'SELECT id FROM villages WHERE id = ? LIMIT 1',
      [parsed.village_id]
    );
    if (vilRows.length === 0) {
      cleanupStoryFile(req.file);
      return res.status(400).json({ error: 'Selected village does not exist.' });
    }

    const [existingRows] = await connection.execute(
      'SELECT id, photo_path FROM stories WHERE id = ? LIMIT 1',
      [id]
    );
    if (existingRows.length === 0) {
      cleanupStoryFile(req.file);
      return res.status(404).json({ error: 'Story not found.' });
    }

    const nextPhotoPath = req.file ? `/uploads/${req.file.filename}` : existingRows[0].photo_path;

    await connection.beginTransaction();

    if (parsed.is_featured === 1) {
      await connection.execute('UPDATE stories SET is_featured = 0');
    }

    await connection.execute(
      `UPDATE stories
       SET type = ?, title = ?, person_name = ?, village_id = ?, description = ?,
           scheme = ?, photo_path = ?, story_date = ?, is_featured = ?
       WHERE id = ?`,
      [
        parsed.type,
        parsed.title,
        parsed.person_name,
        parsed.village_id,
        parsed.description,
        parsed.scheme,
        nextPhotoPath,
        parsed.story_date,
        parsed.is_featured,
        id,
      ]
    );

    await connection.commit();
    return res.json({ ok: true, id, ...parsed, photo_path: nextPhotoPath });
  } catch (err) {
    if (connection) await connection.rollback().catch(() => {});
    cleanupStoryFile(req.file);
    return next(err);
  } finally {
    if (connection) connection.release();
  }
});

router.delete('/stories/:id', async (req, res, next) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ error: 'Invalid story ID.' });
  }

  try {
    const [rows] = await pool.execute('SELECT photo_path FROM stories WHERE id = ? LIMIT 1', [id]);
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Story not found.' });
    }

    await pool.execute('DELETE FROM stories WHERE id = ?', [id]);

    if (rows[0].photo_path) {
      const filePath = path.join(__dirname, '..', rows[0].photo_path.replace(/^\//, ''));
      fs.unlink(filePath, () => {});
    }

    return res.json({ ok: true, id });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
