/**
 * Ticket status transition rules from docs/schema.md.
 * Single source of truth used by both Admin (M4) and Volunteer (M5) routes.
 */
const TRANSITIONS = {
  submitted: {
    in_progress: ['admin'],
  },
  in_progress: {
    awaiting_verification: ['admin'],
  },
  awaiting_verification: {
    resolved: ['volunteer'],
    reopened: ['volunteer'],
  },
  reopened: {
    in_progress: ['admin'],
  },
  resolved: {},
};

/**
 * Checks whether a role is allowed to move a ticket from currentStatus to nextStatus.
 */
function canTransition(currentStatus, nextStatus, actorRole) {
  const allowedNext = TRANSITIONS[currentStatus];
  if (!allowedNext || !allowedNext[nextStatus]) {
    return false;
  }
  return allowedNext[nextStatus].includes(actorRole);
}

/**
 * Returns the list of allowed next statuses for a given currentStatus and actorRole.
 */
function getAllowedNextStatuses(currentStatus, actorRole) {
  const allowedNext = TRANSITIONS[currentStatus] || {};
  return Object.keys(allowedNext).filter((nextStatus) =>
    allowedNext[nextStatus].includes(actorRole)
  );
}

module.exports = { TRANSITIONS, canTransition, getAllowedNextStatuses };
