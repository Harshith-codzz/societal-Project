const crypto = require('crypto');

// 30-character alphabet without look-alike characters (0, O, 1, I, L)
const ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const CODE_LENGTH = 6;

/**
 * Generates a random Ticket ID in the format GP-XXXXXX.
 */
function generateTicketId() {
  let code = '';
  for (let i = 0; i < CODE_LENGTH; i += 1) {
    const index = crypto.randomInt(0, ALPHABET.length);
    code += ALPHABET[index];
  }
  return `GP-${code}`;
}

/**
 * Generates a Ticket ID and verifies it does not collide with an existing row
 * in the complaints table.
 *
 * @param {import('mysql2/promise').PoolConnection | import('mysql2/promise').Pool} db
 * @param {number} [maxAttempts=10]
 * @returns {Promise<string>}
 */
async function generateUniqueTicketId(db, maxAttempts = 10) {
  for (let attempt = 0; attempt < maxAttempts; attempt += 1) {
    const candidate = generateTicketId();
    const [rows] = await db.execute(
      'SELECT 1 FROM complaints WHERE ticket_id = ? LIMIT 1',
      [candidate]
    );
    if (rows.length === 0) {
      return candidate;
    }
  }
  throw new Error('Could not generate a unique Ticket ID. Please try again.');
}

module.exports = { generateTicketId, generateUniqueTicketId };
