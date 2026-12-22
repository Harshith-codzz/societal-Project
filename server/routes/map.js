const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

/**
 * GET /api/map/taluks
 * Returns all taluks with their id, name, and geojson_key so the map can
 * match GeoJSON polygon features to database taluk IDs.
 */
router.get('/taluks', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      'SELECT id, name, name_kn, name_hi, geojson_key FROM taluks ORDER BY name ASC'
    );
    return res.json({ taluks: rows });
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/map/taluks/:id/summary
 * Returns taluk name, gram panchayat count, and village count.
 */
router.get('/taluks/:id/summary', async (req, res, next) => {
  const talukId = Number(req.params.id);
  if (!Number.isInteger(talukId) || talukId <= 0) {
    return res.status(400).json({ error: 'Invalid taluk ID.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT t.id,
              t.name,
              t.name_kn,
              t.name_hi,
              t.geojson_key,
              COUNT(DISTINCT g.id) AS gram_count,
              COUNT(DISTINCT v.id) AS village_count
       FROM taluks t
       LEFT JOIN grams g    ON g.taluk_id = t.id
       LEFT JOIN villages v ON v.gram_id = g.id
       WHERE t.id = ?
       GROUP BY t.id`,
      [talukId]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Taluk not found.' });
    }

    return res.json(rows[0]);
  } catch (err) {
    return next(err);
  }
});

/**
 * GET /api/map/taluks/:id/villages
 * Returns villages with coordinates and their gram panchayat name for the taluk.
 */
router.get('/taluks/:id/villages', async (req, res, next) => {
  const talukId = Number(req.params.id);
  if (!Number.isInteger(talukId) || talukId <= 0) {
    return res.status(400).json({ error: 'Invalid taluk ID.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT v.id,
              v.name,
              v.name_kn,
              v.name_hi,
              v.latitude,
              v.longitude,
              g.name AS gram_name
       FROM villages v
       JOIN grams g ON g.id = v.gram_id
       WHERE g.taluk_id = ?
         AND v.latitude IS NOT NULL
         AND v.longitude IS NOT NULL
       ORDER BY v.name ASC`,
      [talukId]
    );

    return res.json({ villages: rows });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
