/* UI behaviour for report.html (S2 & S3) */
(function () {
  'use strict';

  var formCard = document.getElementById('reportFormCard');
  var form = document.getElementById('reportForm');
  var successCard = document.getElementById('ticketSuccessCard');

  var talukSel = document.getElementById('repTaluk');
  var gramSel = document.getElementById('repGram');
  var villageSel = document.getElementById('repVillage');
  if (window.gpInitCascade) {
    window.gpInitCascade(talukSel, gramSel, villageSel);
  }

  // Category cards selection
  var catCards = document.querySelectorAll('.cat-card');
  catCards.forEach(function (card) {
    var input = card.querySelector('input[type="radio"]');
    card.addEventListener('click', function () {
      catCards.forEach(function (c) { c.classList.remove('selected'); });
      card.classList.add('selected');
      input.checked = true;
      setFieldError('fieldCategory', false);
    });
  });

  // Description character counter (10 to 1000)
  var desc = document.getElementById('repDesc');
  var charCount = document.getElementById('descCharCount');
  function updateCount() {
    var len = desc.value.length;
    charCount.textContent = len + ' / 1000';
    if (len >= 10 && len <= 1000) setFieldError('fieldDesc', false);
  }
  desc.addEventListener('input', updateCount);
  updateCount();

  // Optional Voice Input (Web Speech API, hides cleanly if unsupported)
  var voiceBtn = document.getElementById('voiceBtn');
  var voiceStatus = document.getElementById('voiceStatus');
  var SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRecognition) {
    voiceBtn.classList.add('hidden');
  } else {
    var recognition = new SpeechRecognition();
    var listening = false;
    recognition.interimResults = false;
    recognition.addEventListener('result', function (e) {
      var text = e.results[0][0].transcript || '';
      desc.value = (desc.value ? desc.value + ' ' : '') + text;
      updateCount();
    });
    recognition.addEventListener('end', function () {
      listening = false;
      voiceBtn.classList.remove('listening');
      voiceBtn.querySelector('.voice-label').textContent = 'Speak';
      voiceStatus.textContent = '';
    });
    recognition.addEventListener('error', function () {
      voiceStatus.textContent = 'Voice input unavailable. Please type your complaint.';
    });
    voiceBtn.addEventListener('click', function () {
      if (listening) {
        recognition.stop();
        return;
      }
      var langMap = { en: 'en-IN', kn: 'kn-IN', hi: 'hi-IN' };
      recognition.lang = langMap[document.documentElement.lang] || 'en-IN';
      listening = true;
      voiceBtn.classList.add('listening');
      voiceBtn.querySelector('.voice-label').textContent = 'Stop';
      voiceStatus.textContent = 'Listening... Tap to stop';
      try { recognition.start(); } catch (err) { listening = false; }
    });
  }

  // Photo preview & Remove (JPG/PNG, max 5 MB)
  var photoInput = document.getElementById('repPhoto');
  var photoPreview = document.getElementById('photoPreview');
  var previewImg = document.getElementById('previewImg');
  var previewName = document.getElementById('previewName');
  var previewSize = document.getElementById('previewSize');
  var removePhotoBtn = document.getElementById('removePhotoBtn');

  function clearPhoto() {
    photoInput.value = '';
    previewImg.removeAttribute('src');
    photoPreview.classList.add('hidden');
  }

  photoInput.addEventListener('change', function () {
    var file = photoInput.files && photoInput.files[0];
    if (!file) { clearPhoto(); return; }
    var okType = file.type === 'image/jpeg' || file.type === 'image/png';
    if (!okType) {
      setFieldError('fieldPhoto', true, 'Only JPG and PNG photos are allowed.');
      clearPhoto();
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFieldError('fieldPhoto', true, 'Photo must be 5 MB or smaller.');
      clearPhoto();
      return;
    }
    setFieldError('fieldPhoto', false);
    var reader = new FileReader();
    reader.onload = function (ev) {
      previewImg.src = ev.target.result;
      previewName.textContent = file.name;
      previewSize.textContent = (file.size / 1024 / 1024).toFixed(2) + ' MB';
      photoPreview.classList.remove('hidden');
    };
    reader.readAsDataURL(file);
  });
  removePhotoBtn.addEventListener('click', clearPhoto);

  // Validation helper
  function setFieldError(id, show, msg) {
    var el = document.getElementById(id);
    if (!el) return;
    el.classList.toggle('has-error', !!show);
    if (msg) {
      var errEl = el.querySelector('.field-error');
      if (errEl) errEl.textContent = msg;
    }
  }

  // Generate unique Ticket ID (GP-XXXXXX)
  function randomTicketId() {
    var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    var out = 'GP-';
    for (var attempts = 0; attempts < 10; attempts++) {
      out = 'GP-';
      for (var i = 0; i < 6; i++) out += chars[Math.floor(Math.random() * chars.length)];
      if (!window.gpStore || !window.gpStore.getTicket(out)) return out;
    }
    return out;
  }

  var submitBtn = document.getElementById('submitComplaintBtn');
  var submitSpinner = document.getElementById('submitSpinner');
  var submitLabel = document.getElementById('submitLabel');
  var createdTicketEl = document.getElementById('createdTicketId');
  var copyBtn = document.getElementById('copyTicketBtn');
  var reportAnotherBtn = document.getElementById('reportAnotherBtn');
  var trackThisBtn = document.getElementById('trackThisTicketBtn');

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var valid = true;

    var locOk = talukSel.value && gramSel.value && villageSel.value;
    setFieldError('fieldLocation', !locOk);
    if (!locOk) valid = false;

    var cat = form.querySelector('input[name="category"]:checked');
    setFieldError('fieldCategory', !cat);
    if (!cat) valid = false;

    var descLen = desc.value.trim().length;
    var descOk = descLen >= 10 && descLen <= 1000;
    setFieldError('fieldDesc', !descOk);
    if (!descOk) valid = false;

    var nameVal = document.getElementById('repName').value.trim();
    var nameOk = nameVal.length >= 2 && nameVal.length <= 100;
    setFieldError('fieldName', !nameOk);
    if (!nameOk) valid = false;

    var phoneVal = document.getElementById('repPhone').value.trim();
    var phoneOk = /^[6-9]\d{9}$/.test(phoneVal);
    setFieldError('fieldPhone', !phoneOk);
    if (!phoneOk) valid = false;

    if (!valid) return;

    // Spinner state while compressing optional photo and saving to localStorage
    submitBtn.disabled = true;
    submitSpinner.classList.remove('hidden');
    submitLabel.textContent = 'Submitting...';

    var file = photoInput.files && photoInput.files[0];
    var finalize = function (photoDataUrl) {
      var id = randomTicketId();
      if (window.gpStore) {
        window.gpStore.addTicket({
          id: id,
          taluk: talukSel.value,
          gram: gramSel.value,
          village: villageSel.value,
          category: cat.value,
          description: desc.value.trim(),
          citizenName: nameVal,
          citizenPhone: phoneVal,
          photoDataUrl: photoDataUrl
        });
      }
      setTimeout(function () {
        createdTicketEl.textContent = id;
        trackThisBtn.href = 'track.html?id=' + encodeURIComponent(id);
        formCard.classList.add('hidden');
        successCard.classList.remove('hidden');
        submitBtn.disabled = false;
        submitSpinner.classList.add('hidden');
        submitLabel.textContent = 'Submit Complaint';
        successCard.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (window.gpToast) window.gpToast('Report saved locally as ' + id);
      }, 350);
    };

    if (file && window.gpReadPhotoDataUrl) {
      window.gpReadPhotoDataUrl(file, finalize);
    } else {
      finalize(null);
    }
  });

  // Preview toggle button for demoing S3 directly
  var previewSuccessBtn = document.getElementById('previewSuccessBtn');
  if (previewSuccessBtn) {
    previewSuccessBtn.addEventListener('click', function () {
      createdTicketEl.textContent = 'GP-7K4M2Q';
      trackThisBtn.href = 'track.html?id=GP-7K4M2Q';
      formCard.classList.add('hidden');
      successCard.classList.remove('hidden');
    });
  }

  // Copy Ticket ID button ("Copied" for 2 seconds)
  copyBtn.addEventListener('click', function () {
    var code = createdTicketEl.textContent.trim();
    function markCopied() {
      var orig = copyBtn.textContent;
      copyBtn.textContent = 'Copied';
      setTimeout(function () { copyBtn.textContent = orig; }, 2000);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(code).then(markCopied, markCopied);
    } else {
      markCopied();
    }
  });

  reportAnotherBtn.addEventListener('click', function () {
    form.reset();
    catCards.forEach(function (c) { c.classList.remove('selected'); });
    clearPhoto();
    updateCount();
    successCard.classList.add('hidden');
    formCard.classList.remove('hidden');
  });
})();
