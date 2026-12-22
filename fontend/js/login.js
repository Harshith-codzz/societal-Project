/* UI behaviour for login.html (S8) */
(function () {
  'use strict';

  var tabAdmin = document.getElementById('tabAdminLogin');
  var tabVol = document.getElementById('tabVolunteerLogin');
  var adminForm = document.getElementById('adminLoginForm');
  var volForm = document.getElementById('volunteerLoginForm');
  var errorBox = document.getElementById('loginError');
  var rateBox = document.getElementById('loginRateLimit');

  function clearAlerts() {
    errorBox.classList.add('hidden');
    rateBox.classList.add('hidden');
  }

  function switchTab(role) {
    var isAdmin = role === 'admin';
    tabAdmin.classList.toggle('on', isAdmin);
    tabAdmin.setAttribute('aria-selected', isAdmin ? 'true' : 'false');
    tabVol.classList.toggle('on', !isAdmin);
    tabVol.setAttribute('aria-selected', !isAdmin ? 'true' : 'false');
    adminForm.classList.toggle('hidden', !isAdmin);
    volForm.classList.toggle('hidden', isAdmin);
    clearAlerts();
  }

  tabAdmin.addEventListener('click', function () { switchTab('admin'); });
  tabVol.addEventListener('click', function () { switchTab('volunteer'); });

  // Show/hide toggle for password and PIN
  document.querySelectorAll('[data-toggle-secret]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var input = document.getElementById(btn.getAttribute('data-toggle-secret'));
      if (!input) return;
      var show = input.type === 'password';
      input.type = show ? 'text' : 'password';
      btn.textContent = show ? 'Hide' : 'Show';
      btn.setAttribute('aria-label', show ? 'Hide value' : 'Show value');
    });
  });

  // Admin submit (UI demo redirect to admin.html)
  adminForm.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAlerts();
    var u = document.getElementById('adminUser').value.trim();
    var p = document.getElementById('adminPass').value;
    var ok = true;
    document.getElementById('fieldAdminUser').classList.toggle('has-error', !u);
    document.getElementById('fieldAdminPass').classList.toggle('has-error', !p);
    if (!u || !p) ok = false;
    if (!ok) return;

    var btn = document.getElementById('adminLoginBtn');
    var sp = document.getElementById('adminLoginSpinner');
    btn.disabled = true;
    sp.classList.remove('hidden');
    setTimeout(function () {
      btn.disabled = false;
      sp.classList.add('hidden');
      window.location.href = 'admin.html';
    }, 600);
  });

  // Volunteer submit (UI demo redirect to volunteer.html)
  volForm.addEventListener('submit', function (e) {
    e.preventDefault();
    clearAlerts();
    var ph = document.getElementById('volPhone').value.trim();
    var pin = document.getElementById('volPin').value.trim();
    var phOk = /^[6-9]\d{9}$/.test(ph);
    var pinOk = /^\d{4,6}$/.test(pin);
    document.getElementById('fieldVolPhone').classList.toggle('has-error', !phOk);
    document.getElementById('fieldVolPin').classList.toggle('has-error', !pinOk);
    if (!phOk || !pinOk) return;

    var btn = document.getElementById('volLoginBtn');
    var sp = document.getElementById('volLoginSpinner');
    btn.disabled = true;
    sp.classList.remove('hidden');
    setTimeout(function () {
      btn.disabled = false;
      sp.classList.add('hidden');
      window.location.href = 'volunteer.html';
    }, 600);
  });

  // Preview buttons for error & rate-limit states
  document.getElementById('demoErrorBtn').addEventListener('click', function () {
    clearAlerts();
    errorBox.classList.remove('hidden');
  });
  document.getElementById('demoRateBtn').addEventListener('click', function () {
    clearAlerts();
    rateBox.classList.remove('hidden');
  });
})();
