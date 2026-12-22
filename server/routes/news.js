const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

const ALLOWED_LEVELS = ['district', 'taluk', 'gram', 'village'];

/**
 * GET /api/news?level=&villageId=&limit=&offset=
 * Public news discovery endpoint.
 * - With villageId: uses the "news discovery" query from schema.md (village -> gram -> taluk -> district).
 * - Without villageId: filters by optional level and sorts by published_at DESC.
 */
router.get('/news', async (req, res, next) => {
  const level = req.query.level ? String(req.query.level).trim() : '';
  const villageId = req.query.villageId ? Number(req.query.villageId) : null;
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const offset = Math.max(0, Number(req.query.offset) || 0);

  if (level && !ALLOWED_LEVELS.includes(level)) {
    return res.status(400).json({ error: 'Invalid news level.' });
  }

  if (req.query.villageId && (!Number.isInteger(villageId) || villageId <= 0)) {
    return res.status(400).json({ error: 'Invalid villageId.' });
  }

  try {
    let rows;
    if (villageId) {
      const levelFilter = level ? 'AND n.level = ?' : '';
      const params = level
        ? [villageId, level]
        : [villageId];

      // News discovery query from docs/schema.md: most local first
      [rows] = await pool.execute(
        `SELECT n.id, n.title, n.content, n.level, n.district_id, n.taluk_id, n.gram_id, n.village_id, n.published_at,
                COALESCE(vil.name, g.name, t.name, d.name) AS place_name,
                CASE n.level
                  WHEN 'village' THEN 1
                  WHEN 'gram' THEN 2
                  WHEN 'taluk' THEN 3
                  ELSE 4
                END AS specificity
         FROM news n
         JOIN villages v ON v.id = ?
         JOIN grams vg   ON vg.id = v.gram_id
         JOIN taluks vt  ON vt.id = vg.taluk_id
         LEFT JOIN districts d ON d.id = n.district_id
         LEFT JOIN taluks t    ON t.id = n.taluk_id
         LEFT JOIN grams g     ON g.id = n.gram_id
         LEFT JOIN villages vil ON vil.id = n.village_id
         WHERE (
           (n.level = 'village'  AND n.village_id  = v.id) OR
           (n.level = 'gram'     AND n.gram_id     = vg.id) OR
           (n.level = 'taluk'    AND n.taluk_id    = vt.id) OR
           (n.level = 'district' AND n.district_id = vt.district_id)
         )
         ${levelFilter}
         ORDER BY specificity ASC, n.published_at DESC
         LIMIT ${limit} OFFSET ${offset}`,
        params
      );
    } else {
      const whereSql = level ? 'WHERE n.level = ?' : '';
      const params = level ? [level] : [];

      [rows] = await pool.execute(
        `SELECT n.id, n.title, n.content, n.level, n.district_id, n.taluk_id, n.gram_id, n.village_id, n.published_at,
                COALESCE(vil.name, g.name, t.name, d.name) AS place_name
         FROM news n
         LEFT JOIN districts d  ON d.id = n.district_id
         LEFT JOIN taluks t     ON t.id = n.taluk_id
         LEFT JOIN grams g      ON g.id = n.gram_id
         LEFT JOIN villages vil ON vil.id = n.village_id
         ${whereSql}
         ORDER BY n.published_at DESC
         LIMIT ${limit} OFFSET ${offset}`,
        params
      );
    }

    return res.json({ news: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
