const { requireAuth } = require('./auth');

/**
 * Role-based access control middleware.
 * Usage: router.get('/...', requireAuth, requireRole('admin'), handler)
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied for your role.' });
    }
    return next();
  };
}

const requireAdmin = [requireAuth, requireRole('admin')];
const requireVolunteer = [requireAuth, requireRole('volunteer')];

module.exports = { requireRole, requireAdmin, requireVolunteer };
