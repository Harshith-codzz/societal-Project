/* UI behaviour for volunteer.html (S14).
   Reads/writes tickets via window.gpStore (localStorage demo persistence).
   Volunteers verify Awaiting Verification tickets for their assigned village (Gajanur). */
(function () {
  'use strict';

  var ASSIGNED_VILLAGE = 'Gajanur';
  var modal = document.getElementById('verifyModal');
  var form = document.getElementById('verifyForm');
  var list = document.getElementById('volTicketsList');
  var emptyState = document.getElementById('volEmpty');
  var pendingCountEl = document.getElementById('volPendingCount');
  var activeTicketId = null;

  var photoInput = document.getElementById('verPhoto');
  var photoPreview = document.getElementById('verPhotoPreview');
  var previewImg = document.getElementById('verPreviewImg');
  var removeBtn = document.getElementById('verRemovePhoto');

  function escapeText(str) {
    var div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function categoryIcon(cat) {
    var map = { water: '💧', roads: '🛣️', electricity: '💡', sanitation: '🧹', other: '📌' };
    return map[String(cat || '').toLowerCase()] || '📌';
  }

  function renderQueue() {
    if (!window.gpStore) return;
    var queue = window.gpStore.getTickets().filter(function (t) {
      return t.status === 'awaiting_verification' && t.village === ASSIGNED_VILLAGE;
    });

    pendingCountEl.textContent = queue.length;
    emptyState.classList.toggle('hidden', queue.length > 0);
    list.innerHTML = '';

    queue.forEach(function (t) {
      var days = typeof t.daysWaiting === 'number' ? t.daysWaiting : 0;
      var badgeHtml = t.overdue
        ? '<span class="flag-badge flag-overdue">Waiting ' + days + ' days (Overdue)</span>'
        : '<span class="status-badge st-b-awaiting_verification"><span class="st-dot st-awaiting_verification"></span>Awaiting Verification</span>';

      var photoHtml = t.photoDataUrl
        ? '<img src="' + t.photoDataUrl + '" alt="Complaint photo for ' + escapeText(t.id) + '" style="width:100%;height:100%;object-fit:cover">'
        : '<div class="img-fill ' + escapeText(t.photoClass || 'i-bldg') + '"></div>';

      var card = document.createElement('article');
      card.className = 'card vol-ticket';
      card.innerHTML =
        '<div class="vol-ticket-top">' +
          '<span class="ticket-mono" style="font-size:18px">' + escapeText(t.id) + '</span>' +
          badgeHtml +
        '</div>' +
        '<div>' +
          '<span class="scheme-tag">' + categoryIcon(t.category) + ' ' + escapeText(t.category) + '</span>' +
          '<p style="font-size:14px;line-height:1.45;margin-top:8px">' + escapeText(t.description) + '</p>' +
        '</div>' +
        '<div class="vol-ticket-photo">' + photoHtml + '</div>' +
        '<div class="vol-ticket-meta">' +
          '<span>📅 Marked fixed: <strong>' + escapeText(t.fixedAt || t.created) + '</strong></span>' +
          '<span>⏱ Waiting: <strong>' + days + (days === 1 ? ' day' : ' days') + '</strong></span>' +
        '</div>' +
        '<button type="button" class="btn-primary btn-block" data-verify-ticket="' + escapeText(t.id) + '">Verify</button>';
      list.appendChild(card);
    });
  }

  function updateRadioStyles() {
    var val = (form.querySelector('input[name="verResult"]:checked') || {}).value;
    document.getElementById('labelFixed').classList.toggle('selected-fixed', val === 'fixed');
    document.getElementById('labelNotFixed').classList.toggle('selected-notfixed', val === 'not_fixed');
    if (val) document.getElementById('fieldVerResult').classList.remove('has-error');
  }

  form.querySelectorAll('input[name="verResult"]').forEach(function (r) {
    r.addEventListener('change', updateRadioStyles);
  });

  function clearPhoto() {
    photoInput.value = '';
    previewImg.removeAttribute('src');
    photoPreview.classList.add('hidden');
  }

  photoInput.addEventListener('change', function () {
    var file = photoInput.files && photoInput.files[0];
    if (!file) { clearPhoto(); return; }
    if ((file.type !== 'image/jpeg' && file.type !== 'image/png') || file.size > 5 * 1024 * 1024) {
      document.getElementById('fieldVerPhoto').classList.add('has-error');
      clearPhoto();
      return;
    }
    document.getElementById('fieldVerPhoto').classList.remove('has-error');
    var reader = new FileReader();
    reader.onload = function (ev) {
      previewImg.src = ev.target.result;
      photoPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });
  removeBtn.addEventListener('click', clearPhoto);

  list.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-verify-ticket]');
    if (!btn) return;
    activeTicketId = btn.getAttribute('data-verify-ticket');
    document.getElementById('verifyModalTicketId').textContent = activeTicketId;
    form.reset();
    clearPhoto();
    updateRadioStyles();
    document.getElementById('fieldVerResult').classList.remove('has-error');
    document.getElementById('fieldVerPhoto').classList.remove('has-error');
    modal.classList.remove('hidden');
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var res = form.querySelector('input[name="verResult"]:checked');
    var file = photoInput.files && photoInput.files[0];
    document.getElementById('fieldVerResult').classList.toggle('has-error', !res);
    document.getElementById('fieldVerPhoto').classList.toggle('has-error', !file);
    if (!res || !file) return;

    var btn = document.getElementById('submitVerifyBtn');
    var sp = document.getElementById('verifySpinner');
    btn.disabled = true;
    sp.classList.remove('hidden');

    var remarkText = document.getElementById('verRemark').value.trim();
    var finalize = function (photoDataUrl) {
      var nextStatus = res.value === 'fixed' ? 'resolved' : 'reopened';
      var defaultRemark = nextStatus === 'resolved'
        ? 'Verified fixed on site by volunteer.'
        : 'Volunteer reported the issue is not yet fixed.';
      if (window.gpStore && activeTicketId) {
        window.gpStore.updateTicketStatus(
          activeTicketId,
          nextStatus,
          'Volunteer',
          remarkText || defaultRemark,
          {
            verification: {
              photoDataUrl: photoDataUrl,
              photoClass: 'i-bldg',
              remark: remarkText || defaultRemark,
              date: window.gpStore.formatNow()
            }
          }
        );
      }
      setTimeout(function () {
        btn.disabled = false;
        sp.classList.add('hidden');
        modal.classList.add('hidden');
        activeTicketId = null;
        renderQueue();
        if (window.gpToast) {
          window.gpToast(nextStatus === 'resolved'
            ? 'Verification submitted! Ticket marked Resolved.'
            : 'Verification submitted! Ticket marked Reopened for admin review.');
        }
      }, 300);
    };

    if (window.gpReadPhotoDataUrl) {
      window.gpReadPhotoDataUrl(file, finalize);
    } else {
      finalize(null);
    }
  });

  renderQueue();
})();
