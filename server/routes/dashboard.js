const express = require('express');
const { pool } = require('../config/db');

const router = express.Router();

/**
 * GET /api/dashboard/summary
 * Public dashboard summary:
 * - counts by status + total complaints
 * - total villages count
 * - 10 most recent tickets (no citizen_name or citizen_phone)
 */
router.get('/dashboard/summary', async (req, res, next) => {
  try {
    const [statusRows] = await pool.execute(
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

    for (const row of statusRows) {
      counts[row.status] = Number(row.cnt);
      counts.total += Number(row.cnt);
    }

    const [villageRows] = await pool.execute(
      'SELECT COUNT(*) AS total_villages FROM villages'
    );
    const totalVillages = Number(villageRows[0]?.total_villages || 0);

    const [recentRows] = await pool.execute(
      `SELECT c.ticket_id,
              c.category,
              c.status,
              c.created_at,
              v.name AS village_name
       FROM complaints c
       JOIN villages v ON v.id = c.village_id
       ORDER BY c.created_at DESC
       LIMIT 10`
    );

    return res.json({
      counts,
      total_villages: totalVillages,
      recent_tickets: recentRows,
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
