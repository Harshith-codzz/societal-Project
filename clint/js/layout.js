import { applyTranslations, getCurrentLang } from '/js/i18n.js';
import { getAuthToken, getAuthUser, logout } from '/js/api.js';

/**
 * Shared navbar and footer layout rendered on every page.
 */
const NAV_ITEMS = [
  { href: '/index.html', key: 'nav.home', label: 'Home' },
  { href: '/report.html', key: 'nav.report', label: 'Report' },
  { href: '/track.html', key: 'nav.track', label: 'Track' },
  { href: '/news.html', key: 'nav.news', label: 'News' },
  { href: '/stories.html', key: 'nav.stories', label: 'Stories' },
  { href: '/map.html', key: 'nav.map', label: 'Map' },
  { href: '/login.html', key: 'nav.login', label: 'Login' },
];

export function renderLayout() {
  const currentPath = window.location.pathname === '/' ? '/index.html' : window.location.pathname;
  const savedLang = localStorage.getItem('gp_lang') || 'en';

  const navbarRoot = document.getElementById('navbar-root');
  if (navbarRoot) {
    const user = getAuthToken() ? getAuthUser() : null;
    const linksToRender = NAV_ITEMS.filter((item) => !(user && item.href === '/login.html'));

    let linksHtml = linksToRender
      .map((item) => {
        const activeClass = currentPath.endsWith(item.href) ? ' active' : '';
        return `<li><a class="nav-link${activeClass}" href="${item.href}" data-i18n="${item.key}">${item.label}</a></li>`;
      })
      .join('');

    if (user && (user.role === 'admin' || user.role === 'volunteer')) {
      const panelHref = user.role === 'admin' ? '/admin.html' : '/volunteer.html';
      const panelActive = currentPath.endsWith(panelHref) ? ' active' : '';
      linksHtml += `<li><a class="nav-link${panelActive}" href="${panelHref}" data-i18n="nav.myPanel">My Panel</a></li>`;
    }

    if (user) {
      linksHtml += `<li><button type="button" id="navLogoutBtn" class="nav-link" style="background:none;border:none;cursor:pointer;font:inherit;" data-i18n="nav.logout">Logout</button></li>`;
    }

    const roleBadgeHtml = user && (user.role === 'admin' || user.role === 'volunteer')
      ? `<span id="navRoleLabel" class="nav-role-badge" data-i18n="role.${user.role}">${user.role === 'admin' ? 'Panchayat Office' : 'Volunteer'}</span>`
      : '';

    navbarRoot.innerHTML = `
      <nav class="navbar" aria-label="Main navigation">
        <div class="navbar-inner">
          <a class="navbar-brand" href="/index.html" data-i18n="app.title">
            Shivamogga Gram Panchayat Portal
          </a>
          <button
            type="button"
            class="navbar-toggle"
            id="navToggleBtn"
            aria-expanded="false"
            aria-controls="navMenu"
            aria-label="Toggle navigation"
          >
            ☰
          </button>
          <div class="navbar-menu" id="navMenu">
            <ul class="nav-links">
              ${linksHtml}
            </ul>
            <div class="navbar-actions">
              ${roleBadgeHtml}
              <label for="langSelect" class="sr-only" style="position:absolute;left:-9999px;">Language</label>
              <select id="langSelect" class="lang-select" aria-label="Select language">
                <option value="en" ${savedLang === 'en' ? 'selected' : ''}>English</option>
                <option value="kn" ${savedLang === 'kn' ? 'selected' : ''}>ಕನ್ನಡ</option>
                <option value="hi" ${savedLang === 'hi' ? 'selected' : ''}>हिन्दी</option>
              </select>
            </div>
          </div>
        </div>
      </nav>
    `;

    const toggleBtn = document.getElementById('navToggleBtn');
    const navMenu = document.getElementById('navMenu');
    toggleBtn?.addEventListener('click', () => {
      const isOpen = navMenu.classList.toggle('is-open');
      toggleBtn.setAttribute('aria-expanded', String(isOpen));
    });

    const logoutBtn = document.getElementById('navLogoutBtn');
    logoutBtn?.addEventListener('click', () => {
      logout();
      window.location.href = '/login.html';
    });

    const langSelect = document.getElementById('langSelect');
    langSelect?.addEventListener('change', async (e) => {
      const nextLang = e.target.value;
      localStorage.setItem('gp_lang', nextLang);
      await applyTranslations(nextLang);
      window.dispatchEvent(new CustomEvent('gp:langchange', { detail: { lang: nextLang } }));
    });
  }

  const footerRoot = document.getElementById('footer-root');
  if (footerRoot) {
    footerRoot.innerHTML = `
      <footer class="footer">
        <div class="container">
          <span data-i18n="footer.text">Shivamogga District Gram Panchayat Grievance &amp; Information Portal</span>
        </div>
      </footer>
    `;
  }

  applyTranslations(getCurrentLang());
}

document.addEventListener('DOMContentLoaded', renderLayout);
