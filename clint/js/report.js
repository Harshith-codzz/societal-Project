import '/js/layout.js';
import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';
import { createLocationSelect } from '/js/locationSelect.js';
import { initVoiceInput } from '/js/voiceInput.js';

const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = ['image/jpeg', 'image/png'];
const INDIAN_MOBILE_REGEX = /^[6-9]\d{9}$/;

document.addEventListener('DOMContentLoaded', async () => {
  const formSection = document.getElementById('reportFormSection');
  const successSection = document.getElementById('ticketCreatedSection');
  const form = document.getElementById('complaintForm');
  const errorBanner = document.getElementById('formErrorBanner');

  const categoryGrid = document.getElementById('categoryGrid');
  const descriptionEl = document.getElementById('description');
  const descCounterEl = document.getElementById('descCounter');
  const photoInput = document.getElementById('photoInput');
  const photoPreviewWrap = document.getElementById('photoPreviewWrap');
  const photoPreviewImg = document.getElementById('photoPreviewImg');
  const removePhotoBtn = document.getElementById('removePhotoBtn');
  const nameEl = document.getElementById('citizenName');
  const phoneEl = document.getElementById('citizenPhone');

  const submitBtn = document.getElementById('submitBtn');
  const submitSpinner = document.getElementById('submitSpinner');
  const submitBtnText = document.getElementById('submitBtnText');

  const createdTicketIdEl = document.getElementById('createdTicketId');
  const copyTicketBtn = document.getElementById('copyTicketBtn');
  const trackTicketLink = document.getElementById('trackTicketLink');
  const reportAnotherBtn = document.getElementById('reportAnotherBtn');

  const errEls = {
    location: document.getElementById('errLocation'),
    category: document.getElementById('errCategory'),
    description: document.getElementById('errDescription'),
    photo: document.getElementById('errPhoto'),
    name: document.getElementById('errName'),
    phone: document.getElementById('errPhone'),
  };

  let previewObjectUrl = null;
  let lastCreatedTicketId = '';

  // Mount M1 reusable cascading location selector
  const locationCtrl = await createLocationSelect(
    document.getElementById('reportLocationPicker'),
    {
      idPrefix: 'report-loc',
      onChange: () => setFieldError('location', ''),
    }
  );

  // Initialize M11 Voice Input on description field
  initVoiceInput({
    placeholderEl: document.getElementById('voiceBtnPlaceholder'),
    textareaEl: descriptionEl,
    statusEl: document.getElementById('voiceStatusMsg'),
  });

  function setFieldError(field, message) {
    const el = errEls[field];
    if (!el) return;
    if (!message) {
      el.hidden = true;
      el.textContent = '';
    } else {
      el.hidden = false;
      el.textContent = message;
    }
  }

  function showErrorBanner(message) {
    if (!message) {
      errorBanner.hidden = true;
      errorBanner.textContent = '';
    } else {
      errorBanner.hidden = false;
      errorBanner.textContent = message;
    }
  }

  function clearPhoto() {
    photoInput.value = '';
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
    photoPreviewImg.removeAttribute('src');
    photoPreviewWrap.hidden = true;
    setFieldError('photo', '');
  }

  // Highlight selected category card
  categoryGrid.addEventListener('change', (e) => {
    if (e.target.name === 'category') {
      categoryGrid.querySelectorAll('.category-card').forEach((card) => {
        card.classList.toggle('is-selected', card.querySelector('input').checked);
      });
      setFieldError('category', '');
    }
  });

  // Live description character counter
  descriptionEl.addEventListener('input', () => {
    descCounterEl.textContent = `${descriptionEl.value.length} / 1000`;
    if (descriptionEl.value.trim().length >= 10) {
      setFieldError('description', '');
    }
  });

  // Photo type/size validation + preview
  photoInput.addEventListener('change', () => {
    const file = photoInput.files[0];
    if (!file) {
      clearPhoto();
      return;
    }

    if (!ALLOWED_TYPES.includes(file.type)) {
      clearPhoto();
      setFieldError('photo', t('report.errPhotoType', 'Only JPG and PNG photos are allowed.'));
      return;
    }

    if (file.size > MAX_PHOTO_BYTES) {
      clearPhoto();
      setFieldError('photo', t('report.errPhotoSize', 'Photo must be 5 MB or smaller.'));
      return;
    }

    setFieldError('photo', '');
    if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = URL.createObjectURL(file);
    photoPreviewImg.src = previewObjectUrl;
    photoPreviewWrap.hidden = false;
  });

  removePhotoBtn.addEventListener('click', clearPhoto);

  function validateForm() {
    let valid = true;
    const villageId = locationCtrl.getSelectedVillageId();
    const selectedCategory = form.querySelector('input[name="category"]:checked')?.value || '';
    const desc = descriptionEl.value.trim();
    const name = nameEl.value.trim();
    const phone = phoneEl.value.trim();

    if (!villageId) {
      setFieldError('location', t('report.errLocation', 'Please select Taluk, Gram Panchayat, and Village.'));
      valid = false;
    } else {
      setFieldError('location', '');
    }

    if (!selectedCategory) {
      setFieldError('category', t('report.errCategory', 'Please choose a category.'));
      valid = false;
    } else {
      setFieldError('category', '');
    }

    if (desc.length < 10 || desc.length > 1000) {
      setFieldError('description', t('report.errDescription', 'Description must be between 10 and 1000 characters.'));
      valid = false;
    } else {
      setFieldError('description', '');
    }

    if (name.length < 2 || name.length > 100) {
      setFieldError('name', t('report.errName', 'Name must be between 2 and 100 characters.'));
      valid = false;
    } else {
      setFieldError('name', '');
    }

    if (!INDIAN_MOBILE_REGEX.test(phone)) {
      setFieldError('phone', t('report.errPhone', 'Enter a valid 10-digit mobile number starting with 6, 7, 8, or 9.'));
      valid = false;
    } else {
      setFieldError('phone', '');
    }

    return {
      valid,
      villageId,
      selectedCategory,
      desc,
      name,
      phone,
    };
  }

  function setSubmitting(isSubmitting) {
    submitBtn.disabled = isSubmitting;
    submitSpinner.hidden = !isSubmitting;
    submitBtnText.textContent = isSubmitting
      ? t('report.submitting', 'Submitting...')
      : t('report.submit', 'Submit Complaint');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showErrorBanner('');

    const { valid, villageId, selectedCategory, desc, name, phone } = validateForm();
    if (!valid) return;

    const formData = new FormData();
    formData.append('village_id', String(villageId));
    formData.append('category', selectedCategory);
    formData.append('description', desc);
    formData.append('citizen_name', name);
    formData.append('citizen_phone', phone);
    if (photoInput.files[0]) {
      formData.append('photo', photoInput.files[0]);
    }

    setSubmitting(true);
    try {
      const data = await apiFetch('/complaints', {
        method: 'POST',
        body: formData,
      });

      lastCreatedTicketId = data.ticket_id;
      createdTicketIdEl.textContent = lastCreatedTicketId;
      trackTicketLink.href = `/track.html?id=${encodeURIComponent(lastCreatedTicketId)}`;

      formSection.hidden = true;
      successSection.hidden = false;
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      showErrorBanner(err.message || t('report.errSubmit', 'Could not submit complaint.'));
    } finally {
      setSubmitting(false);
    }
  });

  // Copy Ticket ID button
  copyTicketBtn.addEventListener('click', async () => {
    if (!lastCreatedTicketId) return;
    try {
      await navigator.clipboard.writeText(lastCreatedTicketId);
    } catch {
      // Fallback for older browsers
      const temp = document.createElement('input');
      temp.value = lastCreatedTicketId;
      document.body.appendChild(temp);
      temp.select();
      document.execCommand('copy');
      temp.remove();
    }
    copyTicketBtn.textContent = t('report.copied', 'Copied!');
    setTimeout(() => {
      copyTicketBtn.textContent = t('report.copyTicket', 'Copy Ticket ID');
    }, 2000);
  });

  // Report another problem button
  reportAnotherBtn.addEventListener('click', () => {
    form.reset();
    locationCtrl.reset();
    clearPhoto();
    descCounterEl.textContent = '0 / 1000';
    categoryGrid.querySelectorAll('.category-card').forEach((card) => {
      card.classList.remove('is-selected');
    });
    Object.keys(errEls).forEach((k) => setFieldError(k, ''));
    showErrorBanner('');
    successSection.hidden = true;
    formSection.hidden = false;
  });
});
