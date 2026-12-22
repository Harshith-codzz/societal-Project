/* UI behaviour for track.html (S4).
   Reads saved tickets from localStorage (window.gpStore).
   NEVER exposes citizen name or phone. */
(function () {
  'use strict';

  var form = document.getElementById('trackForm');
  var input = document.getElementById('trackInput');
  var field = document.getElementById('trackField');
  var loadingEl = document.getElementById('trackLoading');
  var notFoundEl = document.getElementById('trackNotFound');
  var errorEl = document.getElementById('trackError');
  var resultEl = document.getElementById('trackResult');

  function hideStates() {
    loadingEl.classList.add('hidden');
    notFoundEl.classList.add('hidden');
    errorEl.classList.add('hidden');
    resultEl.classList.add('hidden');
  }

  function renderPhotoBox(containerEl, photoDataUrl, photoClass, altText) {
    if (!containerEl) return;
    if (photoDataUrl) {
      containerEl.className = 'img-fill';
      containerEl.innerHTML = '';
      var img = document.createElement('img');
      img.src = photoDataUrl;
      img.alt = altText;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      containerEl.appendChild(img);
    } else {
      containerEl.innerHTML = '';
      containerEl.className = 'img-fill ' + (photoClass || 'i-bldg');
    }
  }

  function escapeText(str) {
    var div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  function renderTicket(t) {
    var statusLabels = (window.gpStore && window.gpStore.statusLabels) || {};
    var statusLabel = statusLabels[t.status] || t.status;
    var locParts = [t.village, t.gram, t.taluk].filter(Boolean);

    document.getElementById('resTicketId').textContent = t.id;
    document.getElementById('resCategory').textContent = t.category;
    document.getElementById('resLocation').textContent = locParts.join(', ');
    document.getElementById('resCreated').textContent = t.created;
    document.getElementById('resDesc').textContent = t.description;

    renderPhotoBox(document.getElementById('resPhoto'), t.photoDataUrl, t.photoClass, 'Complaint photo for ' + t.id);

    var badge = document.getElementById('resStatusBadge');
    badge.className = 'status-badge st-b-' + t.status;
    badge.innerHTML = '<span class="st-dot st-' + t.status + '" aria-hidden="true"></span>' + escapeText(statusLabel);

    document.getElementById('awaitingNote').classList.toggle('hidden', t.status !== 'awaiting_verification');
    document.getElementById('reopenedNote').classList.toggle('hidden', t.status !== 'reopened');

    var vBox = document.getElementById('verifiedBox');
    if (t.status === 'resolved' && t.verification) {
      vBox.classList.remove('hidden');
      renderPhotoBox(
        document.getElementById('verPhoto'),
        t.verification.photoDataUrl,
        t.verification.photoClass,
        'Verification photo for ' + t.id
      );
      document.getElementById('verRemark').textContent = t.verification.remark || 'Verified fixed on site.';
      document.getElementById('verDate').textContent = t.verification.date || '';
    } else {
      vBox.classList.add('hidden');
    }

    var tl = document.getElementById('resTimeline');
    tl.innerHTML = '';
    (t.timeline || []).forEach(function (step) {
      var li = document.createElement('div');
      li.className = 'tl-item';
      li.innerHTML =
        '<span class="tl-dot st-' + escapeText(step.status) + '" aria-hidden="true"></span>' +
        '<div class="tl-title">' + escapeText(step.label || statusLabels[step.status] || step.status) +
        ' <span class="tl-role">' + escapeText(step.role) + '</span></div>' +
        '<div class="tl-time">' + escapeText(step.date) + '</div>' +
        (step.remark ? '<div class="tl-remark">' + escapeText(step.remark) + '</div>' : '');
      tl.appendChild(li);
    });

    resultEl.classList.remove('hidden');
  }

  function lookup(rawId) {
    var code = (rawId || '').trim().toUpperCase();
    if (!code) {
      field.classList.add('has-error');
      return;
    }
    field.classList.remove('has-error');
    hideStates();
    loadingEl.classList.remove('hidden');

    setTimeout(function () {
      loadingEl.classList.add('hidden');
      var ticket = window.gpStore ? window.gpStore.getTicket(code) : null;
      if (ticket) {
        renderTicket(ticket);
      } else {
        notFoundEl.classList.remove('hidden');
      }
    }, 200);
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    lookup(input.value);
  });

  document.querySelectorAll('[data-sample-ticket]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var id = btn.getAttribute('data-sample-ticket');
      input.value = id;
      lookup(id);
    });
  });

  document.querySelectorAll('[data-reset-track]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      hideStates();
      input.value = '';
      input.focus();
    });
  });

  // Check URL query ?id=...
  var params = new URLSearchParams(window.location.search);
  var qId = params.get('id');
  if (qId) {
    input.value = qId.toUpperCase();
    lookup(qId);
  }
})();
