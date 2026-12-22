/* UI behaviour for admin.html (S9–S13).
   Reads/writes tickets via window.gpStore (localStorage demo persistence).
   Admin can move tickets Submitted -> In Progress -> Awaiting Verification
   (and Reopened -> In Progress). Admin NEVER gets a Resolve button. */
(function () {
  'use strict';

  function escapeText(str) {
    var div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  }

  // Main admin tabs
  var mainTabs = document.querySelectorAll('#adminMainTabs .tab-btn');
  var panels = {
    tickets: document.getElementById('panelTickets'),
    news: document.getElementById('panelNews'),
    stories: document.getElementById('panelStories'),
    volunteers: document.getElementById('panelVolunteers')
  };

  mainTabs.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var target = btn.getAttribute('data-tab');
      mainTabs.forEach(function (t) {
        t.classList.remove('on');
        t.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('on');
      btn.setAttribute('aria-selected', 'true');
      Object.keys(panels).forEach(function (key) {
        panels[key].classList.toggle('hidden', key !== target);
      });
    });
  });

  // ---------- Tickets tab (S9 / S10) ----------
  var fTaluk = document.getElementById('filterTaluk');
  var fVillage = document.getElementById('filterVillage');
  var fCat = document.getElementById('filterCategory');
  var fStatus = document.getElementById('filterStatus');
  var fSearch = document.getElementById('filterSearch');
  var tbody = document.getElementById('ticketsTableBody');
  var ticketsEmpty = document.getElementById('ticketsEmpty');
  var paginationInfo = document.querySelector('.pagination span');

  function updateCountCards() {
    if (!window.gpStore) return;
    var c = window.gpStore.getCounts();
    ['submitted', 'in_progress', 'awaiting_verification', 'resolved', 'reopened', 'overdue'].forEach(function (k) {
      var el = document.querySelector('#panelTickets [data-stat="' + k + '"]');
      if (el) el.textContent = c[k];
    });
  }

  function populateDynamicFilterOptions(tickets) {
    function syncSelect(sel, defaultLabel, values) {
      var current = sel.value;
      var unique = [];
      values.forEach(function (v) {
        if (v && unique.indexOf(v) === -1) unique.push(v);
      });
      unique.sort();
      sel.innerHTML = '<option value="">' + defaultLabel + '</option>';
      unique.forEach(function (v) {
        var opt = document.createElement('option');
        opt.value = v;
        opt.textContent = v;
        sel.appendChild(opt);
      });
      if (unique.indexOf(current) !== -1) sel.value = current;
    }
    syncSelect(fTaluk, 'All Taluks', tickets.map(function (t) { return t.taluk; }));
    syncSelect(fVillage, 'All Villages', tickets.map(function (t) { return t.village; }));
  }

  function renderTicketsTable() {
    var tickets = window.gpStore ? window.gpStore.getTickets() : [];
    var statusLabels = (window.gpStore && window.gpStore.statusLabels) || {};
    updateCountCards();
    populateDynamicFilterOptions(tickets);

    var q = fSearch.value.trim().toUpperCase();
    var filtered = tickets.filter(function (t) {
      return (!fTaluk.value || t.taluk === fTaluk.value) &&
             (!fVillage.value || t.village === fVillage.value) &&
             (!fCat.value || t.category === fCat.value) &&
             (!fStatus.value || t.status === fStatus.value) &&
             (!q || t.id.toUpperCase().indexOf(q) !== -1);
    });

    tbody.innerHTML = '';
    filtered.forEach(function (t) {
      var flags = [];
      if (t.status === 'awaiting_verification' && t.overdue) {
        flags.push('<span class="flag-badge flag-overdue">Overdue verification</span>');
      }
      if (t.reopenCount > 0) {
        flags.push('<span class="flag-badge flag-reopen">Reopened ×' + t.reopenCount + '</span>');
      }
      var stLabel = statusLabels[t.status] || t.status;
      var tr = document.createElement('tr');
      tr.setAttribute('data-id', t.id);
      tr.innerHTML =
        '<td data-label="Ticket ID"><span class="ticket-mono">' + escapeText(t.id) + '</span></td>' +
        '<td data-label="Category">' + escapeText(t.category) + '</td>' +
        '<td data-label="Village">' + escapeText(t.village) + '</td>' +
        '<td data-label="Status"><span class="status-badge st-b-' + escapeText(t.status) + '"><span class="st-dot st-' + escapeText(t.status) + '"></span>' + escapeText(stLabel) + '</span></td>' +
        '<td data-label="Created">' + escapeText(t.created) + '</td>' +
        '<td data-label="Flags">' + (flags.length ? flags.join(' ') : '—') + '</td>' +
        '<td data-label="Action"><button type="button" class="btn-primary btn-sm" data-view-ticket="' + escapeText(t.id) + '">View</button></td>';
      tbody.appendChild(tr);
    });

    ticketsEmpty.classList.toggle('hidden', filtered.length > 0);
    if (paginationInfo) {
      paginationInfo.textContent = 'Showing ' + filtered.length + ' of ' + tickets.length + ' complaints (saved in browser)';
    }
  }

  [fTaluk, fVillage, fCat, fStatus].forEach(function (el) { el.addEventListener('change', renderTicketsTable); });
  fSearch.addEventListener('input', renderTicketsTable);
  document.getElementById('resetTicketFilters').addEventListener('click', function () {
    fTaluk.value = ''; fVillage.value = ''; fCat.value = ''; fStatus.value = ''; fSearch.value = '';
    renderTicketsTable();
  });

  // Ticket detail drawer
  var drawer = document.getElementById('ticketDrawer');
  var currentTicketId = null;

  function openTicketDrawer(id) {
    var t = window.gpStore ? window.gpStore.getTicket(id) : null;
    if (!t) return;
    var statusLabels = window.gpStore.statusLabels || {};
    currentTicketId = t.id;
    document.getElementById('drTicketId').textContent = t.id;
    document.getElementById('drCitizen').textContent = t.citizenName || '—';
    document.getElementById('drPhone').textContent = t.citizenPhone || '—';
    document.getElementById('drLocation').textContent = [t.village, t.taluk].filter(Boolean).join(', ');
    document.getElementById('drCategory').textContent = t.category;
    document.getElementById('drDesc').textContent = t.description;
    document.getElementById('drRemark').value = '';

    var drPhoto = document.getElementById('drPhoto');
    if (t.photoDataUrl) {
      drPhoto.className = 'img-fill';
      drPhoto.innerHTML = '';
      var img = document.createElement('img');
      img.src = t.photoDataUrl;
      img.alt = 'Complaint photo for ' + t.id;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = 'cover';
      drPhoto.appendChild(img);
    } else {
      drPhoto.innerHTML = '';
      drPhoto.className = 'img-fill ' + (t.photoClass || 'i-bldg');
    }

    var badge = document.getElementById('drStatus');
    badge.className = 'status-badge st-b-' + t.status;
    badge.innerHTML = '<span class="st-dot st-' + t.status + '"></span>' + escapeText(statusLabels[t.status] || t.status);

    var tl = document.getElementById('drTimeline');
    tl.innerHTML = '';
    (t.timeline || []).forEach(function (item) {
      var div = document.createElement('div');
      div.className = 'tl-item';
      div.innerHTML =
        '<span class="tl-dot st-' + escapeText(item.status) + '"></span>' +
        '<div class="tl-title">' + escapeText(item.label || statusLabels[item.status] || item.status) +
        ' <span class="tl-role">' + escapeText(item.role) + '</span></div>' +
        '<div class="tl-time">' + escapeText(item.date) + '</div>' +
        (item.remark ? '<div class="tl-remark">' + escapeText(item.remark) + '</div>' : '');
      tl.appendChild(div);
    });

    // Strict lifecycle buttons (NEVER a Resolve button for admin)
    var actionBtn = document.getElementById('drActionBtn');
    var noteEl = document.getElementById('drStatusNote');
    actionBtn.classList.remove('hidden');
    noteEl.classList.add('hidden');

    if (t.status === 'submitted' || t.status === 'reopened') {
      actionBtn.textContent = t.status === 'reopened' ? 'Resume Work (In Progress)' : 'Start Work (In Progress)';
      actionBtn.setAttribute('data-next-status', 'in_progress');
    } else if (t.status === 'in_progress') {
      actionBtn.textContent = 'Mark as Fixed (Awaiting Verification)';
      actionBtn.setAttribute('data-next-status', 'awaiting_verification');
    } else if (t.status === 'awaiting_verification') {
      actionBtn.classList.add('hidden');
      noteEl.className = 'alert alert-purple';
      noteEl.textContent = 'This ticket is awaiting on-site verification by a village volunteer. Admin cannot mark it Resolved.';
      noteEl.classList.remove('hidden');
    } else {
      actionBtn.classList.add('hidden');
      noteEl.className = 'alert alert-success';
      noteEl.textContent = 'This ticket has been verified and resolved by a volunteer.';
      noteEl.classList.remove('hidden');
    }

    drawer.classList.remove('hidden');
  }

  tbody.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-view-ticket]');
    if (btn) openTicketDrawer(btn.getAttribute('data-view-ticket'));
  });

  document.getElementById('drActionBtn').addEventListener('click', function () {
    var next = this.getAttribute('data-next-status');
    if (!currentTicketId || !next || !window.gpStore) return;
    var remark = document.getElementById('drRemark').value.trim();
    window.gpStore.updateTicketStatus(
      currentTicketId,
      next,
      'Admin',
      remark || (next === 'awaiting_verification' ? 'Work marked fixed; awaiting volunteer verification.' : 'Status updated to In Progress.')
    );
    renderTicketsTable();
    openTicketDrawer(currentTicketId);
    if (window.gpToast) {
      window.gpToast('Ticket ' + currentTicketId + ' updated to ' + (window.gpStore.statusLabels[next] || next));
    }
  });

  renderTicketsTable();

  // ---------- Generic toggle helper for News / Stories / Volunteers forms ----------
  function wireFormCard(toggleBtnId, cardId, cancelBtnId, formId, titleId, defaultTitle, toastMsg) {
    var card = document.getElementById(cardId);
    var form = document.getElementById(formId);
    var titleEl = document.getElementById(titleId);
    document.getElementById(toggleBtnId).addEventListener('click', function () {
      titleEl.textContent = defaultTitle;
      form.reset();
      card.classList.remove('hidden');
      card.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
    document.getElementById(cancelBtnId).addEventListener('click', function () {
      card.classList.add('hidden');
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      card.classList.add('hidden');
      if (window.gpToast) window.gpToast(toastMsg);
    });
  }

  wireFormCard('addNewsBtn', 'newsFormCard', 'cancelNewsBtn', 'newsAdminForm', 'newsFormTitle', 'Add News', 'News item saved (demo).');
  wireFormCard('addStoryBtn', 'storyFormCard', 'cancelStoryBtn', 'storyAdminForm', 'storyFormTitle', 'Add Story / Achievement', 'Story saved (demo).');
  wireFormCard('addVolunteerBtn', 'volunteerFormCard', 'cancelVolunteerBtn', 'volunteerAdminForm', 'volunteerFormTitle', 'Add Volunteer', 'Volunteer saved (demo).');

  // Edit buttons open populated form card
  document.getElementById('adminNewsList').addEventListener('click', function (e) {
    var edit = e.target.closest('[data-edit-news]');
    if (edit) {
      document.getElementById('newsFormTitle').textContent = 'Edit News';
      document.getElementById('newsFormTitleInput').value = edit.closest('.admin-list-row').querySelector('h4').textContent;
      document.getElementById('newsFormCard').classList.remove('hidden');
    }
    var del = e.target.closest('[data-delete-item]');
    if (del) openConfirm(del.getAttribute('data-delete-item'), del.closest('.admin-list-row'));
  });

  document.getElementById('adminStoriesList').addEventListener('click', function (e) {
    var edit = e.target.closest('[data-edit-story]');
    if (edit) {
      document.getElementById('storyFormTitle').textContent = 'Edit Story / Achievement';
      document.getElementById('storyFormTitleInput').value = edit.closest('.admin-list-row').querySelector('h4').textContent;
      document.getElementById('storyFormCard').classList.remove('hidden');
    }
    var del = e.target.closest('[data-delete-story]');
    if (del) openConfirm('Permanently delete "' + del.getAttribute('data-delete-story') + '"? This cannot be undone.', del.closest('.admin-list-row'));
  });

  document.getElementById('volunteersTableBody').addEventListener('click', function (e) {
    var edit = e.target.closest('[data-edit-vol]');
    if (edit) {
      var tr = edit.closest('tr');
      document.getElementById('volunteerFormTitle').textContent = 'Edit Volunteer';
      document.getElementById('volNameInput').value = tr.querySelector('[data-label="Name"]').textContent;
      document.getElementById('volPhoneInput').value = tr.querySelector('[data-label="Phone"]').textContent;
      document.getElementById('volunteerFormCard').classList.remove('hidden');
    }
    var reset = e.target.closest('[data-reset-pin]');
    if (reset && window.gpToast) window.gpToast('PIN reset modal triggered for ' + reset.getAttribute('data-reset-pin') + ' (demo).');
    var toggle = e.target.closest('[data-toggle-vol]');
    if (toggle) {
      var row = toggle.closest('tr');
      var badge = row.querySelector('.status-badge');
      var isActive = badge.textContent.trim() === 'Active';
      badge.className = 'status-badge ' + (isActive ? 'st-b-submitted' : 'st-b-resolved');
      badge.textContent = isActive ? 'Inactive' : 'Active';
      toggle.textContent = isActive ? 'Activate' : 'Deactivate';
    }
    var del = e.target.closest('[data-delete-vol]');
    if (del) openConfirm('Permanently delete volunteer "' + del.getAttribute('data-delete-vol') + '"? This cannot be undone.', del.closest('tr'));
  });

  // Confirm delete modal
  var confirmModal = document.getElementById('confirmDeleteModal');
  var pendingDeleteEl = null;
  function openConfirm(msg, el) {
    document.getElementById('confirmDeleteMsg').textContent = msg;
    pendingDeleteEl = el;
    confirmModal.classList.remove('hidden');
  }
  document.getElementById('confirmDeleteBtn').addEventListener('click', function () {
    if (pendingDeleteEl) { pendingDeleteEl.remove(); pendingDeleteEl = null; }
    confirmModal.classList.add('hidden');
    if (window.gpToast) window.gpToast('Item deleted (demo).');
  });
})();
