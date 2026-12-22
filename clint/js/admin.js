import '/js/layout.js';
import { apiFetch, getAuthToken, getAuthUser, logout } from '/js/api.js';
import { t } from '/js/i18n.js';
import { createLocationSelect } from '/js/locationSelect.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Guard: must be logged in as admin
  const token = getAuthToken();
  const user = getAuthUser();
  if (!token || !user || user.role !== 'admin') {
    window.location.replace('/login.html');
    return;
  }

  // Tab switching
  const tabBtns = document.querySelectorAll('.tabs .tab-btn');
  const tabPanels = {
    tickets: document.getElementById('tab-tickets'),
    volunteers: document.getElementById('tab-volunteers'),
    news: document.getElementById('tab-news'),
    stories: document.getElementById('tab-stories'),
  };

  tabBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.tab;
      tabBtns.forEach((b) => b.classList.toggle('is-active', b === btn));
      Object.entries(tabPanels).forEach(([key, panel]) => {
        panel.hidden = key !== target;
      });
    });
  });

  // Filters & table refs
  const filterSearch = document.getElementById('filterSearch');
  const filterTaluk = document.getElementById('filterTaluk');
  const filterVillage = document.getElementById('filterVillage');
  const filterCategory = document.getElementById('filterCategory');
  const filterStatus = document.getElementById('filterStatus');
  const clearFiltersBtn = document.getElementById('clearFiltersBtn');

  const ticketsError = document.getElementById('ticketsErrorBanner');
  const ticketsLoading = document.getElementById('ticketsLoading');
  const ticketsEmpty = document.getElementById('ticketsEmpty');
  const ticketsTableWrap = document.getElementById('ticketsTableWrap');
  const ticketsTableBody = document.getElementById('ticketsTableBody');
  const paginationRow = document.getElementById('paginationRow');
  const prevPageBtn = document.getElementById('prevPageBtn');
  const nextPageBtn = document.getElementById('nextPageBtn');
  const pageInfo = document.getElementById('pageInfo');

  // Drawer refs
  const drawer = document.getElementById('ticketDrawer');
  const closeDrawerBtn = document.getElementById('closeDrawerBtn');
  const drawerError = document.getElementById('drawerErrorBanner');
  const drawerTicketId = document.getElementById('drawerTicketId');
  const drawerStatusBadge = document.getElementById('drawerStatusBadge');
  const drawerFlags = document.getElementById('drawerFlags');
  const drawerCitizenName = document.getElementById('drawerCitizenName');
  const drawerCitizenPhone = document.getElementById('drawerCitizenPhone');
  const drawerCategory = document.getElementById('drawerCategory');
  const drawerLocation = document.getElementById('drawerLocation');
  const drawerDescription = document.getElementById('drawerDescription');
  const drawerPhotoWrap = document.getElementById('drawerPhotoWrap');
  const drawerPhoto = document.getElementById('drawerPhoto');
  const drawerActionFormWrap = document.getElementById('drawerActionFormWrap');
  const drawerRemark = document.getElementById('drawerRemark');
  const drawerActionBtn = document.getElementById('drawerActionBtn');
  const drawerNoActionNote = document.getElementById('drawerNoActionNote');
  const drawerTimeline = document.getElementById('drawerTimeline');

  let currentPage = 1;
  let activeComplaint = null;

  async function loadTalukFilter() {
    try {
      const data = await apiFetch('/taluks');
      for (const taluk of data.taluks || []) {
        const opt = document.createElement('option');
        opt.value = String(taluk.id);
        opt.textContent = taluk.name;
        filterTaluk.appendChild(opt);
      }
    } catch {
      // Non-fatal
    }
  }

  async function loadVillagesForTaluk(talukId) {
    filterVillage.innerHTML = `<option value="">${t('admin.filterVillage', 'All Villages')}</option>`;
    filterVillage.disabled = true;
    if (!talukId) return;

    try {
      const gramsData = await apiFetch(`/taluks/${talukId}/grams`);
      const grams = gramsData.grams || [];
      for (const gram of grams) {
        const vData = await apiFetch(`/grams/${gram.id}/villages`);
        for (const v of vData.villages || []) {
          const opt = document.createElement('option');
          opt.value = String(v.id);
          opt.textContent = `${v.name} (${gram.name})`;
          filterVillage.appendChild(opt);
        }
      }
      filterVillage.disabled = filterVillage.options.length <= 1;
    } catch {
      // Non-fatal
    }
  }

  function updateCounts(counts) {
    document.getElementById('cntTotal').textContent = counts.total ?? 0;
    document.getElementById('cntSubmitted').textContent = counts.submitted ?? 0;
    document.getElementById('cntInProgress').textContent = counts.in_progress ?? 0;
    document.getElementById('cntAwaiting').textContent = counts.awaiting_verification ?? 0;
    document.getElementById('cntResolved').textContent = counts.resolved ?? 0;
    document.getElementById('cntReopened').textContent = counts.reopened ?? 0;
  }

  function renderFlagsHtml(item) {
    const flags = [];
    if (item.reopen_count > 0) {
      flags.push(`<span class="flag-badge flag-reopened">${t('admin.reopenFlag', 'Reopened')} (${item.reopen_count})</span>`);
    }
    if (item.is_overdue) {
      flags.push(`<span class="flag-badge flag-overdue">${t('admin.overdueFlag', 'Overdue verification')}</span>`);
    }
    return flags.join('');
  }

  async function loadComplaints(page = 1) {
    currentPage = page;
    ticketsError.hidden = true;
    ticketsLoading.hidden = false;
    ticketsEmpty.hidden = true;
    ticketsTableWrap.hidden = true;
    paginationRow.hidden = true;

    const params = new URLSearchParams({ page: String(page), limit: '15' });
    if (filterSearch.value.trim()) params.set('search', filterSearch.value.trim());
    if (filterTaluk.value) params.set('taluk_id', filterTaluk.value);
    if (filterVillage.value) params.set('village_id', filterVillage.value);
    if (filterCategory.value) params.set('category', filterCategory.value);
    if (filterStatus.value) params.set('status', filterStatus.value);

    try {
      const data = await apiFetch(`/admin/complaints?${params.toString()}`);
      updateCounts(data.counts || {});

      const list = data.complaints || [];
      ticketsLoading.hidden = true;

      if (list.length === 0) {
        ticketsEmpty.hidden = false;
        return;
      }

      ticketsTableBody.innerHTML = '';
      for (const item of list) {
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td><strong>${item.ticket_id}</strong></td>
          <td>${t(`report.cat.${item.category}`, item.category)}</td>
          <td>${item.village_name}, ${item.taluk_name}</td>
          <td><span class="status-badge status-${item.status}">${t(`status.${item.status}`, item.status)}</span></td>
          <td>${renderFlagsHtml(item) || '—'}</td>
          <td>${new Date(item.created_at).toLocaleDateString()}</td>
          <td><button type="button" class="btn btn-secondary view-ticket-btn" data-id="${item.id}">${t('admin.viewBtn', 'View')}</button></td>
        `;
        ticketsTableBody.appendChild(tr);
      }

      ticketsTableWrap.hidden = false;

      const { page: cur, totalPages } = data.pagination;
      pageInfo.textContent = `${cur} / ${totalPages}`;
      prevPageBtn.disabled = cur <= 1;
      nextPageBtn.disabled = cur >= totalPages;
      paginationRow.hidden = false;
    } catch (err) {
      ticketsLoading.hidden = true;
      if (err.status === 401 || err.status === 403) {
        logout();
        window.location.replace('/login.html');
        return;
      }
      ticketsError.hidden = false;
      ticketsError.textContent = err.message;
    }
  }

  async function openDrawer(complaintId) {
    drawerError.hidden = true;
    drawerRemark.value = '';
    drawer.hidden = false;

    try {
      const detail = await apiFetch(`/admin/complaints/${complaintId}`);
      activeComplaint = detail;

      drawerTicketId.textContent = detail.ticket_id;
      drawerStatusBadge.className = `status-badge status-${detail.status}`;
      drawerStatusBadge.textContent = t(`status.${detail.status}`, detail.status);
      drawerFlags.innerHTML = renderFlagsHtml(detail);

      drawerCitizenName.textContent = detail.citizen_name;
      drawerCitizenPhone.textContent = detail.citizen_phone;
      drawerCategory.textContent = t(`report.cat.${detail.category}`, detail.category);
      drawerLocation.textContent = `${detail.village_name}, ${detail.gram_name}, ${detail.taluk_name}`;
      drawerDescription.textContent = detail.description;

      if (detail.image_path) {
        drawerPhotoWrap.hidden = false;
        drawerPhoto.src = detail.image_path;
      } else {
        drawerPhotoWrap.hidden = true;
      }

      // Action button per status
      let nextStatus = null;
      let btnLabel = '';
      if (detail.status === 'submitted') {
        nextStatus = 'in_progress';
        btnLabel = t('admin.btnStartWork', 'Start Work (In Progress)');
      } else if (detail.status === 'reopened') {
        nextStatus = 'in_progress';
        btnLabel = t('admin.btnResumeWork', 'Resume Work (In Progress)');
      } else if (detail.status === 'in_progress') {
        nextStatus = 'awaiting_verification';
        btnLabel = t('admin.btnMarkFixed', 'Mark as Fixed (Awaiting Verification)');
      }

      if (nextStatus) {
        drawerActionFormWrap.hidden = false;
        drawerNoActionNote.hidden = true;
        drawerActionBtn.dataset.nextStatus = nextStatus;
        drawerActionBtn.textContent = btnLabel;
      } else {
        drawerActionFormWrap.hidden = true;
        drawerNoActionNote.hidden = false;
        drawerNoActionNote.textContent =
          detail.status === 'resolved'
            ? t('admin.resolvedNote', 'This ticket has been verified and resolved by a volunteer.')
            : t('admin.awaitingVolunteerNote', 'This ticket is awaiting on-site verification by a village volunteer. Admin cannot mark it Resolved.');
      }

      // Timeline
      drawerTimeline.innerHTML = '';
      for (const entry of detail.timeline || []) {
        const li = document.createElement('li');
        li.className = 'timeline-item';
        li.innerHTML = `
          <div><strong>${t(`status.${entry.status}`, entry.status)}</strong></div>
          <div class="timeline-meta">${t(`role.${entry.actor_role}`, entry.actor_role)} • ${new Date(entry.created_at).toLocaleString()}</div>
        `;
        if (entry.remark) {
          const r = document.createElement('div');
          r.textContent = entry.remark;
          li.appendChild(r);
        }
        drawerTimeline.appendChild(li);
      }
    } catch (err) {
      drawerError.hidden = false;
      drawerError.textContent = err.message;
    }
  }

  drawerActionBtn.addEventListener('click', async () => {
    if (!activeComplaint) return;
    const nextStatus = drawerActionBtn.dataset.nextStatus;
    if (!nextStatus) return;

    drawerError.hidden = true;
    drawerActionBtn.disabled = true;

    try {
      await apiFetch(`/admin/complaints/${activeComplaint.id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({
          status: nextStatus,
          remark: drawerRemark.value.trim() || undefined,
        }),
      });
      await openDrawer(activeComplaint.id);
      await loadComplaints(currentPage);
    } catch (err) {
      drawerError.hidden = false;
      drawerError.textContent = err.message;
    } finally {
      drawerActionBtn.disabled = false;
    }
  });

  ticketsTableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('.view-ticket-btn');
    if (btn) {
      openDrawer(btn.dataset.id);
    }
  });

  closeDrawerBtn.addEventListener('click', () => {
    drawer.hidden = true;
    activeComplaint = null;
  });

  drawer.addEventListener('click', (e) => {
    if (e.target === drawer) {
      drawer.hidden = true;
      activeComplaint = null;
    }
  });

  // Filter events
  let searchTimer = null;
  filterSearch.addEventListener('input', () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => loadComplaints(1), 250);
  });

  filterTaluk.addEventListener('change', async () => {
    await loadVillagesForTaluk(filterTaluk.value);
    loadComplaints(1);
  });

  filterVillage.addEventListener('change', () => loadComplaints(1));
  filterCategory.addEventListener('change', () => loadComplaints(1));
  filterStatus.addEventListener('change', () => loadComplaints(1));

  clearFiltersBtn.addEventListener('click', () => {
    filterSearch.value = '';
    filterTaluk.value = '';
    filterVillage.innerHTML = `<option value="">${t('admin.filterVillage', 'All Villages')}</option>`;
    filterVillage.disabled = true;
    filterCategory.value = '';
    filterStatus.value = '';
    loadComplaints(1);
  });

  prevPageBtn.addEventListener('click', () => {
    if (currentPage > 1) loadComplaints(currentPage - 1);
  });

  nextPageBtn.addEventListener('click', () => {
    loadComplaints(currentPage + 1);
  });

  await loadTalukFilter();
  await loadComplaints(1);

  // ---------- M5: Volunteers Tab (S13) ----------
  const volFormTitle = document.getElementById('volFormTitle');
  const volForm = document.getElementById('volunteerForm');
  const volEditId = document.getElementById('volEditId');
  const volNameInput = document.getElementById('volNameInput');
  const volPhoneInput = document.getElementById('volPhoneInput');
  const volPinGroup = document.getElementById('volPinGroup');
  const volPinInput = document.getElementById('volPinInput');
  const volCancelEditBtn = document.getElementById('volCancelEditBtn');
  const volFormError = document.getElementById('volFormError');
  const volFormSuccess = document.getElementById('volFormSuccess');

  const volLoading = document.getElementById('volLoading');
  const volEmpty = document.getElementById('volEmpty');
  const volTableWrap = document.getElementById('volTableWrap');
  const volTableBody = document.getElementById('volTableBody');

  const volLocationCtrl = await createLocationSelect(
    document.getElementById('volLocationPicker'),
    { idPrefix: 'vol-loc', required: true }
  );

  function showVolFeedback(type, msg) {
    volFormError.hidden = type !== 'error' || !msg;
    volFormError.textContent = type === 'error' ? msg : '';
    volFormSuccess.hidden = type !== 'success' || !msg;
    volFormSuccess.textContent = type === 'success' ? msg : '';
  }

  function resetVolForm() {
    volEditId.value = '';
    volForm.reset();
    volLocationCtrl.reset();
    volPinGroup.hidden = false;
    volPinInput.required = true;
    volCancelEditBtn.hidden = true;
    volFormTitle.textContent = t('volMgmt.addTitle', 'Add Volunteer');
  }

  async function loadVolunteers() {
    volLoading.hidden = false;
    volEmpty.hidden = true;
    volTableWrap.hidden = true;

    try {
      const data = await apiFetch('/admin/volunteers');
      const list = data.volunteers || [];
      volLoading.hidden = true;

      if (list.length === 0) {
        volEmpty.hidden = false;
        return;
      }

      volTableBody.innerHTML = '';
      for (const v of list) {
        const tr = document.createElement('tr');
        const statusBadge = v.is_active
          ? `<span class="status-badge status-resolved">${t('volMgmt.active', 'Active')}</span>`
          : `<span class="status-badge status-reopened">${t('volMgmt.inactive', 'Inactive')}</span>`;

        tr.innerHTML = `
          <td><strong>${v.name}</strong></td>
          <td>${v.phone}</td>
          <td>${v.village_name}, ${v.taluk_name}</td>
          <td>${statusBadge}</td>
          <td>
            <div style="display:flex;flex-wrap:wrap;gap:0.35rem;">
              <button type="button" class="btn btn-secondary vol-edit-btn" data-id="${v.id}" data-name="${v.name}" data-phone="${v.phone}">${t('volMgmt.editBtn', 'Edit')}</button>
              <button type="button" class="btn btn-secondary vol-pin-btn" data-id="${v.id}">${t('volMgmt.resetPinBtn', 'Reset PIN')}</button>
              <button type="button" class="btn btn-secondary vol-toggle-btn" data-id="${v.id}" data-active="${v.is_active ? '1' : '0'}">${v.is_active ? t('volMgmt.deactivateBtn', 'Deactivate') : t('volMgmt.activateBtn', 'Activate')}</button>
              <button type="button" class="btn btn-secondary vol-delete-btn" data-id="${v.id}">${t('volMgmt.deleteBtn', 'Delete')}</button>
            </div>
          </td>
        `;
        volTableBody.appendChild(tr);
      }
      volTableWrap.hidden = false;
    } catch (err) {
      volLoading.hidden = true;
      showVolFeedback('error', err.message);
    }
  }

  volForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    showVolFeedback('', '');

    const editId = volEditId.value;
    const name = volNameInput.value.trim();
    const phone = volPhoneInput.value.trim();
    const villageId = volLocationCtrl.getSelectedVillageId();
    const pin = volPinInput.value.trim();

    if (!villageId) {
      showVolFeedback('error', t('report.errLocation', 'Please select Taluk, Gram Panchayat, and Village.'));
      return;
    }

    try {
      if (editId) {
        await apiFetch(`/admin/volunteers/${editId}`, {
          method: 'PUT',
          body: JSON.stringify({ name, phone, village_id: villageId }),
        });
      } else {
        await apiFetch('/admin/volunteers', {
          method: 'POST',
          body: JSON.stringify({ name, phone, village_id: villageId, pin }),
        });
      }
      resetVolForm();
      await loadVolunteers();
    } catch (err) {
      showVolFeedback('error', err.message);
    }
  });

  volCancelEditBtn.addEventListener('click', () => {
    resetVolForm();
    showVolFeedback('', '');
  });

  volTableBody.addEventListener('click', async (e) => {
    const editBtn = e.target.closest('.vol-edit-btn');
    const pinBtn = e.target.closest('.vol-pin-btn');
    const toggleBtn = e.target.closest('.vol-toggle-btn');
    const deleteBtn = e.target.closest('.vol-delete-btn');

    if (editBtn) {
      showVolFeedback('', '');
      volEditId.value = editBtn.dataset.id;
      volNameInput.value = editBtn.dataset.name;
      volPhoneInput.value = editBtn.dataset.phone;
      volPinGroup.hidden = true;
      volPinInput.required = false;
      volCancelEditBtn.hidden = false;
      volFormTitle.textContent = t('volMgmt.editTitle', 'Edit Volunteer');
      volForm.scrollIntoView({ behavior: 'smooth' });
      return;
    }

    if (pinBtn) {
      const newPin = window.prompt(t('volMgmt.promptPin', 'Enter a new 4 to 6 digit PIN:'));
      if (!newPin) return;
      try {
        await apiFetch(`/admin/volunteers/${pinBtn.dataset.id}/pin`, {
          method: 'PATCH',
          body: JSON.stringify({ pin: newPin.trim() }),
        });
        showVolFeedback('success', t('volMgmt.pinUpdated', 'PIN updated.'));
      } catch (err) {
        showVolFeedback('error', err.message);
      }
      return;
    }

    if (toggleBtn) {
      const nextActive = toggleBtn.dataset.active !== '1';
      try {
        await apiFetch(`/admin/volunteers/${toggleBtn.dataset.id}/active`, {
          method: 'PATCH',
          body: JSON.stringify({ is_active: nextActive }),
        });
        await loadVolunteers();
      } catch (err) {
        showVolFeedback('error', err.message);
      }
      return;
    }

    if (deleteBtn) {
      if (!window.confirm(t('volMgmt.confirmDelete', 'Delete this volunteer permanently?'))) return;
      try {
        await apiFetch(`/admin/volunteers/${deleteBtn.dataset.id}`, { method: 'DELETE' });
        await loadVolunteers();
      } catch (err) {
        showVolFeedback('error', err.message);
      }
    }
  });

  await loadVolunteers();

  // ---------- Confirm Modal Helper (S11 / S12) ----------
  const confirmModal = document.getElementById('adminConfirmModal');
  const confirmMsg = document.getElementById('adminConfirmMessage');
  const confirmCancelBtn = document.getElementById('adminConfirmCancelBtn');
  const confirmOkBtn = document.getElementById('adminConfirmOkBtn');
  let confirmCallback = null;

  function openConfirmModal(message, onConfirm) {
    confirmMsg.textContent = message;
    confirmCallback = onConfirm;
    confirmModal.hidden = false;
  }

  confirmCancelBtn.addEventListener('click', () => {
    confirmModal.hidden = true;
    confirmCallback = null;
  });

  confirmOkBtn.addEventListener('click', async () => {
    if (confirmCallback) {
      await confirmCallback();
    }
    confirmModal.hidden = true;
    confirmCallback = null;
  });

  // ---------- M7: Admin News Tab (S11) ----------
  const newsForm = document.getElementById('adminNewsForm');
  const newsFormTitle = document.getElementById('newsFormTitle');
  const newsFormError = document.getElementById('newsFormError');
  const newsEditId = document.getElementById('newsEditId');
  const newsTitleInput = document.getElementById('newsTitleInput');
  const newsLevelSelect = document.getElementById('newsLevelSelect');
  const newsTalukWrap = document.getElementById('newsTalukWrap');
  const newsGramWrap = document.getElementById('newsGramWrap');
  const newsVillageWrap = document.getElementById('newsVillageWrap');
  const newsTalukSelect = document.getElementById('newsTalukSelect');
  const newsGramSelect = document.getElementById('newsGramSelect');
  const newsVillageSelect = document.getElementById('newsVillageSelect');
  const newsContentInput = document.getElementById('newsContentInput');
  const newsCancelEditBtn = document.getElementById('newsCancelEditBtn');
  const adminNewsTableBody = document.getElementById('adminNewsTableBody');

  async function initNewsPlaces() {
    const tData = await apiFetch('/taluks');
    newsTalukSelect.innerHTML = `<option value="">${t('location.selectTaluk', 'Select Taluk')}</option>`;
    for (const tk of tData.taluks || []) {
      const opt = document.createElement('option');
      opt.value = String(tk.id);
      opt.textContent = tk.name;
      newsTalukSelect.appendChild(opt);
    }
  }

  function updateNewsPlaceVisibility() {
    const lvl = newsLevelSelect.value;
    newsTalukWrap.hidden = lvl === 'district';
    newsGramWrap.hidden = lvl === 'district' || lvl === 'taluk';
    newsVillageWrap.hidden = lvl !== 'village';
  }

  newsLevelSelect.addEventListener('change', updateNewsPlaceVisibility);

  newsTalukSelect.addEventListener('change', async () => {
    newsGramSelect.innerHTML = `<option value="">${t('location.selectGram', 'Select Gram Panchayat')}</option>`;
    newsVillageSelect.innerHTML = `<option value="">${t('location.selectVillage', 'Select Village')}</option>`;
    if (!newsTalukSelect.value) return;
    const gData = await apiFetch(`/taluks/${newsTalukSelect.value}/grams`);
    for (const g of gData.grams || []) {
      const opt = document.createElement('option');
      opt.value = String(g.id);
      opt.textContent = g.name;
      newsGramSelect.appendChild(opt);
    }
  });

  newsGramSelect.addEventListener('change', async () => {
    newsVillageSelect.innerHTML = `<option value="">${t('location.selectVillage', 'Select Village')}</option>`;
    if (!newsGramSelect.value) return;
    const vData = await apiFetch(`/grams/${newsGramSelect.value}/villages`);
    for (const v of vData.villages || []) {
      const opt = document.createElement('option');
      opt.value = String(v.id);
      opt.textContent = v.name;
      newsVillageSelect.appendChild(opt);
    }
  });

  async function loadAdminNews() {
    try {
      const data = await apiFetch('/news?limit=50&offset=0');
      adminNewsTableBody.innerHTML = '';
      for (const n of data.news || []) {
        const tr = document.createElement('tr');
        const levelKey = `news.tab${n.level.charAt(0).toUpperCase()}${n.level.slice(1)}`;
        tr.innerHTML = `
          <td><strong>${n.title}</strong></td>
          <td><span class="level-badge">${t(levelKey, n.level)}</span></td>
          <td>${n.place_name || ''}</td>
          <td>${new Date(n.published_at).toLocaleDateString()}</td>
          <td>
            <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary news-edit-btn">${t('volMgmt.editBtn', 'Edit')}</button>
              <button type="button" class="btn btn-secondary news-del-btn">${t('volMgmt.deleteBtn', 'Delete')}</button>
            </div>
          </td>
        `;
        tr.querySelector('.news-edit-btn').addEventListener('click', () => {
          newsEditId.value = String(n.id);
          newsTitleInput.value = n.title;
          newsContentInput.value = n.content;
          newsLevelSelect.value = n.level;
          updateNewsPlaceVisibility();
          newsCancelEditBtn.hidden = false;
          newsFormTitle.textContent = t('newsMgmt.editTitle', 'Edit News');
          newsForm.scrollIntoView({ behavior: 'smooth' });
        });
        tr.querySelector('.news-del-btn').addEventListener('click', () => {
          openConfirmModal(t('newsMgmt.confirmDelete', 'Delete this news item?'), async () => {
            await apiFetch(`/admin/news/${n.id}`, { method: 'DELETE' });
            await loadAdminNews();
          });
        });
        adminNewsTableBody.appendChild(tr);
      }
    } catch {
      // ignore
    }
  }

  newsForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    newsFormError.hidden = true;
    const level = newsLevelSelect.value;
    const payload = {
      title: newsTitleInput.value.trim(),
      content: newsContentInput.value.trim(),
      level,
      district_id: level === 'district' ? 1 : undefined,
      taluk_id: level === 'taluk' ? Number(newsTalukSelect.value) : undefined,
      gram_id: level === 'gram' ? Number(newsGramSelect.value) : undefined,
      village_id: level === 'village' ? Number(newsVillageSelect.value) : undefined,
    };

    try {
      const editId = newsEditId.value;
      if (editId) {
        await apiFetch(`/admin/news/${editId}`, { method: 'PUT', body: JSON.stringify(payload) });
      } else {
        await apiFetch('/admin/news', { method: 'POST', body: JSON.stringify(payload) });
      }
      newsEditId.value = '';
      newsForm.reset();
      updateNewsPlaceVisibility();
      newsCancelEditBtn.hidden = true;
      newsFormTitle.textContent = t('newsMgmt.addTitle', 'Add News');
      await loadAdminNews();
    } catch (err) {
      newsFormError.hidden = false;
      newsFormError.textContent = err.message;
    }
  });

  newsCancelEditBtn.addEventListener('click', () => {
    newsEditId.value = '';
    newsForm.reset();
    updateNewsPlaceVisibility();
    newsCancelEditBtn.hidden = true;
    newsFormTitle.textContent = t('newsMgmt.addTitle', 'Add News');
  });

  await initNewsPlaces();
  updateNewsPlaceVisibility();
  await loadAdminNews();

  // ---------- M8: Admin Stories Tab (S12) ----------
  const storyForm = document.getElementById('adminStoryForm');
  const storyFormTitle = document.getElementById('storyFormTitle');
  const storyFormError = document.getElementById('storyFormError');
  const storyEditId = document.getElementById('storyEditId');
  const storyTypeSelect = document.getElementById('storyTypeSelect');
  const storyPersonInput = document.getElementById('storyPersonInput');
  const storyDateInput = document.getElementById('storyDateInput');
  const storyTitleInput = document.getElementById('storyTitleInput');
  const storySchemeInput = document.getElementById('storySchemeInput');
  const storyDescInput = document.getElementById('storyDescInput');
  const storyPhotoInput = document.getElementById('storyPhotoInput');
  const storyFeaturedInput = document.getElementById('storyFeaturedInput');
  const storyCancelEditBtn = document.getElementById('storyCancelEditBtn');
  const adminStoriesTableBody = document.getElementById('adminStoriesTableBody');

  const storyLocCtrl = await createLocationSelect(
    document.getElementById('storyLocationPicker'),
    { idPrefix: 'story-loc', required: true }
  );

  async function loadAdminStories() {
    try {
      const data = await apiFetch('/stories?limit=50&offset=0');
      adminStoriesTableBody.innerHTML = '';
      for (const s of data.stories || []) {
        const tr = document.createElement('tr');
        const typeLabel = s.type === 'achievement'
          ? t('stories.typeAchievement', 'Achievement')
          : t('stories.typeStory', 'Success Story');
        tr.innerHTML = `
          <td><strong>${s.title}</strong> ${s.is_featured ? `<span class="status-badge status-resolved">${t('stories.featuredBadge', 'Featured')}</span>` : ''}</td>
          <td>${typeLabel}</td>
          <td>${s.village_name}</td>
          <td>${String(s.story_date).slice(0, 10)}</td>
          <td>
            <div style="display:flex;gap:0.35rem;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary story-edit-btn">${t('volMgmt.editBtn', 'Edit')}</button>
              <button type="button" class="btn btn-secondary story-del-btn">${t('volMgmt.deleteBtn', 'Delete')}</button>
            </div>
          </td>
        `;
        tr.querySelector('.story-edit-btn').addEventListener('click', () => {
          storyEditId.value = String(s.id);
          storyTypeSelect.value = s.type;
          storyPersonInput.value = s.person_name;
          storyDateInput.value = String(s.story_date).slice(0, 10);
          storyTitleInput.value = s.title;
          storySchemeInput.value = s.scheme || '';
          storyDescInput.value = s.description;
          storyFeaturedInput.checked = Boolean(s.is_featured);
          storyCancelEditBtn.hidden = false;
          storyFormTitle.textContent = t('storiesMgmt.editTitle', 'Edit Story / Achievement');
          storyForm.scrollIntoView({ behavior: 'smooth' });
        });
        tr.querySelector('.story-del-btn').addEventListener('click', () => {
          openConfirmModal(
            t('storiesMgmt.confirmDelete', 'Permanently delete this story? This cannot be undone.'),
            async () => {
              await apiFetch(`/admin/stories/${s.id}`, { method: 'DELETE' });
              await loadAdminStories();
            }
          );
        });
        adminStoriesTableBody.appendChild(tr);
      }
    } catch {
      // ignore
    }
  }

  storyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    storyFormError.hidden = true;

    const villageId = storyLocCtrl.getSelectedVillageId();
    if (!villageId) {
      storyFormError.hidden = false;
      storyFormError.textContent = t('report.errLocation', 'Please select Taluk, Gram Panchayat, and Village.');
      return;
    }

    const formData = new FormData();
    formData.append('type', storyTypeSelect.value);
    formData.append('person_name', storyPersonInput.value.trim());
    formData.append('story_date', storyDateInput.value);
    formData.append('title', storyTitleInput.value.trim());
    formData.append('village_id', String(villageId));
    formData.append('scheme', storySchemeInput.value.trim());
    formData.append('description', storyDescInput.value.trim());
    formData.append('is_featured', storyFeaturedInput.checked ? '1' : '0');
    if (storyPhotoInput.files[0]) {
      formData.append('photo', storyPhotoInput.files[0]);
    }

    try {
      const editId = storyEditId.value;
      if (editId) {
        await apiFetch(`/admin/stories/${editId}`, { method: 'PUT', body: formData });
      } else {
        await apiFetch('/admin/stories', { method: 'POST', body: formData });
      }
      storyEditId.value = '';
      storyForm.reset();
      storyLocCtrl.reset();
      storyCancelEditBtn.hidden = true;
      storyFormTitle.textContent = t('storiesMgmt.addTitle', 'Add Story / Achievement');
      await loadAdminStories();
    } catch (err) {
      storyFormError.hidden = false;
      storyFormError.textContent = err.message;
    }
  });

  storyCancelEditBtn.addEventListener('click', () => {
    storyEditId.value = '';
    storyForm.reset();
    storyLocCtrl.reset();
    storyCancelEditBtn.hidden = true;
    storyFormTitle.textContent = t('storiesMgmt.addTitle', 'Add Story / Achievement');
  });

  await loadAdminStories();

  window.addEventListener('gp:langchange', () => {
    loadComplaints(currentPage);
    loadVolunteers();
    loadAdminNews();
    loadAdminStories();
  });
});
