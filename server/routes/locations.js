const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

/**
 * Helper to validate positive integer route params.
 */
function parsePositiveInt(value) {
  const num = Number(value);
  return Number.isInteger(num) && num > 0 ? num : null;
}

/**
 * GET /api/taluks
 * Returns all taluks in Shivamogga district ordered by name.
 */
router.get('/taluks', async (req, res, next) => {
  try {
    const [rows] = await pool.execute(
      `SELECT id, district_id, name, name_kn, name_hi, geojson_key
       FROM taluks
       ORDER BY name ASC`
    );
    res.json({ taluks: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/taluks/:id/grams
 * Returns all gram panchayats belonging to the given taluk.
 */
router.get('/taluks/:id/grams', async (req, res, next) => {
  const talukId = parsePositiveInt(req.params.id);
  if (!talukId) {
    return res.status(400).json({ error: 'Invalid taluk ID.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id, taluk_id, name, name_kn, name_hi
       FROM grams
       WHERE taluk_id = ?
       ORDER BY name ASC`,
      [talukId]
    );
    res.json({ grams: rows });
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/grams/:id/villages
 * Returns all villages belonging to the given gram panchayat.
 */
router.get('/grams/:id/villages', async (req, res, next) => {
  const gramId = parsePositiveInt(req.params.id);
  if (!gramId) {
    return res.status(400).json({ error: 'Invalid gram panchayat ID.' });
  }

  try {
    const [rows] = await pool.execute(
      `SELECT id, gram_id, name, name_kn, name_hi, latitude, longitude
       FROM villages
       WHERE gram_id = ?
       ORDER BY name ASC`,
      [gramId]
    );
    res.json({ villages: rows });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
