const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

const ALLOWED_TYPES = ['story', 'achievement'];

/**
 * GET /api/stories?type=&limit=&offset=
 * Public stories & achievements endpoint.
 * Returns newest first plus the single featured item separately.
 */
router.get('/stories', async (req, res, next) => {
  const type = req.query.type ? String(req.query.type).trim() : '';
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 12));
  const offset = Math.max(0, Number(req.query.offset) || 0);

  if (type && !ALLOWED_TYPES.includes(type)) {
    return res.status(400).json({ error: 'Invalid story type.' });
  }

  try {
    const whereSql = type ? 'WHERE s.type = ?' : '';
    const params = type ? [type] : [];

    const [rows] = await pool.execute(
      `SELECT s.id, s.type, s.title, s.person_name, s.village_id, s.description,
              s.scheme, s.photo_path, s.story_date, s.is_featured, s.created_at,
              v.name AS village_name, g.name AS gram_name, t.name AS taluk_name
       FROM stories s
       JOIN villages v ON v.id = s.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       ${whereSql}
       ORDER BY s.story_date DESC, s.id DESC
       LIMIT ${limit} OFFSET ${offset}`,
      params
    );

    const [featuredRows] = await pool.execute(
      `SELECT s.id, s.type, s.title, s.person_name, s.village_id, s.description,
              s.scheme, s.photo_path, s.story_date, s.is_featured,
              v.name AS village_name, g.name AS gram_name, t.name AS taluk_name
       FROM stories s
       JOIN villages v ON v.id = s.village_id
       JOIN grams g    ON g.id = v.gram_id
       JOIN taluks t   ON t.id = g.taluk_id
       WHERE s.is_featured = 1
       LIMIT 1`
    );

    return res.json({
      featured: featuredRows[0] ? { ...featuredRows[0], is_featured: true } : null,
      stories: rows.map((r) => ({ ...r, is_featured: Boolean(r.is_featured) })),
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
