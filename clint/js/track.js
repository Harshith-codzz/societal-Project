import '/js/layout.js';
import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';

const TICKET_ID_REGEX = /^GP-[A-Z0-9]{6}$/;

function pickPlace(obj, prefix) {
  const lang = localStorage.getItem('gp_lang') || 'en';
  if (lang === 'kn' && obj[`${prefix}_kn`]) return obj[`${prefix}_kn`];
  if (lang === 'hi' && obj[`${prefix}_hi`]) return obj[`${prefix}_hi`];
  return obj[prefix];
}

function formatDateTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  return Number.isNaN(d.getTime()) ? String(isoString) : d.toLocaleString();
}

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('trackForm');
  const input = document.getElementById('ticketIdInput');
  const inputError = document.getElementById('trackInputError');

  const loadingEl = document.getElementById('trackLoading');
  const notFoundEl = document.getElementById('trackNotFound');
  const resultEl = document.getElementById('trackResultSection');

  const resTicketId = document.getElementById('resTicketId');
  const resStatusBadge = document.getElementById('resStatusBadge');
  const awaitingNotice = document.getElementById('awaitingNotice');
  const reopenedNotice = document.getElementById('reopenedNotice');
  const verifiedBox = document.getElementById('verifiedBox');
  const resVerifiedAt = document.getElementById('resVerifiedAt');
  const verifiedRemarkRow = document.getElementById('verifiedRemarkRow');
  const resVerifiedRemark = document.getElementById('resVerifiedRemark');
  const verifiedPhotoWrap = document.getElementById('verifiedPhotoWrap');
  const resVerifiedPhoto = document.getElementById('resVerifiedPhoto');

  const resCategory = document.getElementById('resCategory');
  const resLocation = document.getElementById('resLocation');
  const resCreatedAt = document.getElementById('resCreatedAt');
  const resDescription = document.getElementById('resDescription');
  const resProblemPhotoWrap = document.getElementById('resProblemPhotoWrap');
  const resProblemPhoto = document.getElementById('resProblemPhoto');
  const resTimeline = document.getElementById('resTimeline');

  let currentTicket = null;

  function showOnly(section) {
    loadingEl.hidden = section !== 'loading';
    notFoundEl.hidden = section !== 'notFound';
    resultEl.hidden = section !== 'result';
  }

  function renderTicket(ticket) {
    currentTicket = ticket;
    resTicketId.textContent = ticket.ticket_id;

    resStatusBadge.className = `status-badge status-${ticket.status}`;
    resStatusBadge.textContent = t(`status.${ticket.status}`, ticket.status);

    awaitingNotice.hidden = ticket.status !== 'awaiting_verification';
    reopenedNotice.hidden = ticket.status !== 'reopened';

    // Verified by volunteer box (only shown when resolved)
    if (ticket.status === 'resolved') {
      verifiedBox.hidden = false;
      resVerifiedAt.textContent = formatDateTime(ticket.verified_at);

      if (ticket.verification_remark) {
        verifiedRemarkRow.hidden = false;
        resVerifiedRemark.textContent = ticket.verification_remark;
      } else {
        verifiedRemarkRow.hidden = true;
      }

      if (ticket.verification_photo) {
        verifiedPhotoWrap.hidden = false;
        resVerifiedPhoto.src = ticket.verification_photo;
      } else {
        verifiedPhotoWrap.hidden = true;
      }
    } else {
      verifiedBox.hidden = true;
    }

    resCategory.textContent = t(`report.cat.${ticket.category}`, ticket.category);
    resLocation.textContent = `${pickPlace(ticket, 'village_name')}, ${pickPlace(ticket, 'gram_name')}, ${pickPlace(ticket, 'taluk_name')}`;
    resCreatedAt.textContent = formatDateTime(ticket.created_at);
    resDescription.textContent = ticket.description;

    if (ticket.image_path) {
      resProblemPhotoWrap.hidden = false;
      resProblemPhoto.src = ticket.image_path;
    } else {
      resProblemPhotoWrap.hidden = true;
    }

    // Vertical timeline
    resTimeline.innerHTML = '';
    for (const item of ticket.timeline || []) {
      const li = document.createElement('li');
      li.className = 'timeline-item';

      const statusText = t(`status.${item.status}`, item.status);
      const roleText = t(`role.${item.actor_role}`, item.actor_role);
      const timeText = formatDateTime(item.created_at);

      const titleEl = document.createElement('div');
      titleEl.innerHTML = `<strong>${statusText}</strong>`;

      const metaEl = document.createElement('div');
      metaEl.className = 'timeline-meta';
      metaEl.textContent = `${roleText} • ${timeText}`;

      li.appendChild(titleEl);
      li.appendChild(metaEl);

      if (item.remark) {
        const remarkEl = document.createElement('div');
        remarkEl.textContent = item.remark;
        li.appendChild(remarkEl);
      }

      resTimeline.appendChild(li);
    }

    showOnly('result');
  }

  async function lookupTicket(rawId) {
    const ticketId = String(rawId || '').trim().toUpperCase();
    input.value = ticketId;

    if (!TICKET_ID_REGEX.test(ticketId)) {
      inputError.hidden = false;
      inputError.textContent = t('track.invalidFormat', 'Please enter a valid Ticket ID in the format GP-XXXXXX.');
      return;
    }

    inputError.hidden = true;
    inputError.textContent = '';
    showOnly('loading');

    try {
      const data = await apiFetch(`/track/${encodeURIComponent(ticketId)}`);
      renderTicket(data);
    } catch (err) {
      currentTicket = null;
      showOnly('notFound');
    }
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    lookupTicket(input.value);
  });

  document.querySelectorAll('.search-another-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      currentTicket = null;
      input.value = '';
      inputError.hidden = true;
      showOnly('none');
      input.focus();
    });
  });

  // Re-render dynamic status/category/role labels if user switches language
  window.addEventListener('gp:langchange', () => {
    if (currentTicket) {
      renderTicket(currentTicket);
    }
  });

  // Auto-track if ?id= (or ?ticketId=) is in the URL
  const params = new URLSearchParams(window.location.search);
  const urlId = params.get('id') || params.get('ticketId');
  if (urlId) {
    lookupTicket(urlId);
  }
});
