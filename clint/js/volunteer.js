import '/js/layout.js';
import { apiFetch, getAuthToken, getAuthUser, logout } from '/js/api.js';
import { t } from '/js/i18n.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];

document.addEventListener('DOMContentLoaded', async () => {
  const token = getAuthToken();
  const user = getAuthUser();
  if (!token || !user || user.role !== 'volunteer') {
    window.location.replace('/login.html');
    return;
  }

  document.getElementById('volHeaderName').textContent = user.name || '';
  document.getElementById('volHeaderVillage').textContent = user.village_name || '';

  const toastEl = document.getElementById('volSuccessToast');
  const listErrorEl = document.getElementById('volListError');
  const loadingEl = document.getElementById('volTicketsLoading');
  const emptyEl = document.getElementById('volTicketsEmpty');
  const listEl = document.getElementById('volTicketsList');

  const modal = document.getElementById('verifyModal');
  const closeVerifyBtn = document.getElementById('closeVerifyBtn');
  const verifyTicketTitle = document.getElementById('verifyTicketTitle');
  const verifyError = document.getElementById('verifyErrorBanner');
  const verifyForm = document.getElementById('verifyForm');
  const photoInput = document.getElementById('verifyPhotoInput');
  const photoPreviewWrap = document.getElementById('verifyPhotoPreviewWrap');
  const photoPreviewImg = document.getElementById('verifyPhotoPreviewImg');
  const remarkInput = document.getElementById('verifyRemarkInput');
  const submitBtn = document.getElementById('verifySubmitBtn');
  const spinner = document.getElementById('verifySpinner');
  const submitText = document.getElementById('verifySubmitText');

  let activeTicketId = null;
  let previewUrl = null;

  function clearVerifyForm() {
    verifyForm.reset();
    verifyForm.querySelectorAll('.category-card').forEach((c) => c.classList.remove('is-selected'));
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      previewUrl = null;
    }
    photoPreviewWrap.hidden = true;
    photoPreviewImg.removeAttribute('src');
    verifyError.hidden = true;
    verifyError.textContent = '';
  }

  async function loadPendingTickets() {
    loadingEl.hidden = false;
    emptyEl.hidden = true;
    listErrorEl.hidden = true;
    listEl.innerHTML = '';

    try {
      const data = await apiFetch('/volunteer/tickets');
      const tickets = data.tickets || [];
      loadingEl.hidden = true;

      if (tickets.length === 0) {
        emptyEl.hidden = false;
        return;
      }

      for (const item of tickets) {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <div class="ticket-header">
            <strong>${item.ticket_id}</strong>
            <span class="status-badge status-${item.status}">${t(`status.${item.status}`, item.status)}</span>
          </div>
          <p style="margin: 0.25rem 0;">
            <strong>${t(`report.cat.${item.category}`, item.category)}</strong> •
            ${item.village_name}, ${item.gram_name}
          </p>
          <p style="margin: 0.5rem 0; white-space: pre-wrap;">${item.description}</p>
          ${item.image_path ? `<img src="${item.image_path}" alt="Reported problem" class="photo-preview-img" style="margin-bottom: 0.75rem;" />` : ''}
          <div>
            <button type="button" class="btn btn-primary open-verify-btn" data-id="${item.id}" data-ticket="${item.ticket_id}">
              ${t('volunteer.verifyBtn', 'Verify')}
            </button>
          </div>
        `;
        listEl.appendChild(card);
      }
    } catch (err) {
      loadingEl.hidden = true;
      if (err.status === 401 || err.status === 403) {
        logout();
        window.location.replace('/login.html');
        return;
      }
      listErrorEl.hidden = false;
      listErrorEl.textContent = err.message;
    }
  }

  listEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.open-verify-btn');
    if (!btn) return;
    activeTicketId = btn.dataset.id;
    verifyTicketTitle.textContent = btn.dataset.ticket;
    clearVerifyForm();
    modal.hidden = false;
  });

  closeVerifyBtn.addEventListener('click', () => {
    modal.hidden = true;
    activeTicketId = null;
  });

  verifyForm.addEventListener('change', (e) => {
    if (e.target.name === 'result') {
      verifyForm.querySelectorAll('.category-card').forEach((card) => {
        card.classList.toggle('is-selected', card.querySelector('input').checked);
      });
    }
  });

  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    verifyError.hidden = true;
    if (!file) {
      photoPreviewWrap.hidden = true;
      return;
    }
    if (!ALLOWED_TYPES.includes(file.type)) {
      photoInput.value = '';
      photoPreviewWrap.hidden = true;
      verifyError.hidden = false;
      verifyError.textContent = t('report.errPhotoType', 'Only JPG and PNG photos are allowed.');
      return;
    }
    if (file.size > MAX_PHOTO_BYTES) {
      photoInput.value = '';
      photoPreviewWrap.hidden = true;
      verifyError.hidden = false;
      verifyError.textContent = t('report.errPhotoSize', 'Photo must be 5 MB or smaller.');
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    previewUrl = URL.createObjectURL(file);
    photoPreviewImg.src = previewUrl;
    photoPreviewWrap.hidden = false;
  });

  verifyForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!activeTicketId) return;

    verifyError.hidden = true;
    const result = verifyForm.querySelector('input[name="result"]:checked')?.value;
    const file = photoInput.files[0];

    if (!result) {
      verifyError.hidden = false;
      verifyError.textContent = t('volunteer.errResult', 'Please select Fixed or Not Fixed.');
      return;
    }
    if (!file) {
      verifyError.hidden = false;
      verifyError.textContent = t('volunteer.errPhotoRequired', 'Please upload a site photo (JPG or PNG).');
      return;
    }

    const formData = new FormData();
    formData.append('result', result);
    formData.append('photo', file);
    if (remarkInput.value.trim()) {
      formData.append('remark', remarkInput.value.trim());
    }

    submitBtn.disabled = true;
    spinner.hidden = false;
    submitText.textContent = t('volunteer.submitting', 'Submitting...');

    try {
      await apiFetch(`/volunteer/tickets/${activeTicketId}/verify`, {
        method: 'POST',
        body: formData,
      });

      modal.hidden = true;
      activeTicketId = null;
      toastEl.hidden = false;
      setTimeout(() => {
        toastEl.hidden = true;
      }, 4000);
      await loadPendingTickets();
    } catch (err) {
      verifyError.hidden = false;
      verifyError.textContent = err.message;
    } finally {
      submitBtn.disabled = false;
      spinner.hidden = true;
      submitText.textContent = t('volunteer.submitBtn', 'Submit Verification');
    }
  });

  window.addEventListener('gp:langchange', () => {
    loadPendingTickets();
  });

  await loadPendingTickets();
});
