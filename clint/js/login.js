import '/js/layout.js';
import { apiFetch, getAuthToken, getAuthUser, setAuthToken, setAuthUser } from '/js/api.js';
import { t } from '/js/i18n.js';

document.addEventListener('DOMContentLoaded', () => {
  // Redirect if already logged in
  const existingUser = getAuthToken() ? getAuthUser() : null;
  if (existingUser?.role === 'admin') {
    window.location.replace('/admin.html');
    return;
  }
  if (existingUser?.role === 'volunteer') {
    window.location.replace('/volunteer.html');
    return;
  }

  const tabAdminBtn = document.getElementById('tabAdminBtn');
  const tabVolunteerBtn = document.getElementById('tabVolunteerBtn');
  const adminPanel = document.getElementById('adminLoginPanel');
  const volunteerPanel = document.getElementById('volunteerLoginPanel');

  const form = document.getElementById('adminLoginForm');
  const usernameEl = document.getElementById('adminUsername');
  const passwordEl = document.getElementById('adminPassword');
  const errorBanner = document.getElementById('loginErrorBanner');
  const submitBtn = document.getElementById('adminLoginBtn');
  const spinner = document.getElementById('loginSpinner');
  const btnText = document.getElementById('loginBtnText');

  function switchTab(tab) {
    const isAdmin = tab === 'admin';
    tabAdminBtn.classList.toggle('is-active', isAdmin);
    tabVolunteerBtn.classList.toggle('is-active', !isAdmin);
    tabAdminBtn.setAttribute('aria-selected', String(isAdmin));
    tabVolunteerBtn.setAttribute('aria-selected', String(!isAdmin));
    adminPanel.hidden = !isAdmin;
    volunteerPanel.hidden = isAdmin;
  }

  tabAdminBtn.addEventListener('click', () => switchTab('admin'));
  tabVolunteerBtn.addEventListener('click', () => switchTab('volunteer'));

  function setError(msg) {
    if (!msg) {
      errorBanner.hidden = true;
      errorBanner.textContent = '';
    } else {
      errorBanner.hidden = false;
      errorBanner.textContent = msg;
    }
  }

  function setLoading(loading) {
    submitBtn.disabled = loading;
    spinner.hidden = !loading;
    btnText.textContent = loading
      ? t('login.signingIn', 'Signing in...')
      : t('login.signIn', 'Sign In');
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    setError('');

    const username = usernameEl.value.trim();
    const password = passwordEl.value;

    if (!username || !password) {
      setError(t('login.errRequired', 'Please enter both username and password.'));
      return;
    }

    setLoading(true);
    try {
      const data = await apiFetch('/admin/login', {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      });

      setAuthToken(data.token);
      setAuthUser(data.user);
      window.location.href = '/admin.html';
    } catch (err) {
      setError(err.message || 'Invalid username or password.');
    } finally {
      setLoading(false);
    }
  });

  // Volunteer login form (M5)
  const volForm = document.getElementById('volunteerLoginForm');
  const volPhoneEl = document.getElementById('volPhone');
  const volPinEl = document.getElementById('volPin');
  const volErrorBanner = document.getElementById('volErrorBanner');
  const volLoginBtn = document.getElementById('volLoginBtn');
  const volSpinner = document.getElementById('volLoginSpinner');
  const volBtnText = document.getElementById('volLoginBtnText');

  volForm?.addEventListener('submit', async (e) => {
    e.preventDefault();
    volErrorBanner.hidden = true;
    volErrorBanner.textContent = '';

    const phone = volPhoneEl.value.trim();
    const pin = volPinEl.value.trim();

    if (!/^[6-9]\d{9}$/.test(phone) || !/^\d{4,6}$/.test(pin)) {
      volErrorBanner.hidden = false;
      volErrorBanner.textContent = t(
        'login.errVolunteerRequired',
        'Please enter a valid 10-digit phone number and 4 to 6 digit PIN.'
      );
      return;
    }

    volLoginBtn.disabled = true;
    volSpinner.hidden = false;
    volBtnText.textContent = t('login.signingIn', 'Signing in...');

    try {
      const data = await apiFetch('/volunteer/login', {
        method: 'POST',
        body: JSON.stringify({ phone, pin }),
      });

      setAuthToken(data.token);
      setAuthUser(data.user);
      window.location.href = '/volunteer.html';
    } catch (err) {
      volErrorBanner.hidden = false;
      volErrorBanner.textContent = err.message || 'Invalid phone number or PIN.';
    } finally {
      volLoginBtn.disabled = false;
      volSpinner.hidden = true;
      volBtnText.textContent = t('login.signIn', 'Sign In');
    }
  });
});
