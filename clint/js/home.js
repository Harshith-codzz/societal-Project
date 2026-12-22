import '/js/layout.js';
import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';
import { createLocationSelect } from '/js/locationSelect.js';

document.addEventListener('DOMContentLoaded', async () => {
  // Hero quick-track form
  const heroTrackForm = document.getElementById('heroTrackForm');
  const heroTicketInput = document.getElementById('heroTicketInput');
  heroTrackForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = heroTicketInput.value.trim().toUpperCase();
    window.location.href = id ? `/track.html?id=${encodeURIComponent(id)}` : '/track.html';
  });

  // ---------- Section 1: Dashboard Summary (M6) ----------
  const dashLoading = document.getElementById('dashLoading');
  const dashContent = document.getElementById('dashContent');
  const dashErrorBanner = document.getElementById('dashErrorBanner');
  const dashErrorText = document.getElementById('dashErrorText');
  const dashRetryBtn = document.getElementById('dashRetryBtn');
  const dashEmpty = document.getElementById('dashEmpty');
  const dashTableWrap = document.getElementById('dashTableWrap');
  const dashTableBody = document.getElementById('dashTableBody');

  async function loadDashboard() {
    dashLoading.hidden = false;
    dashContent.hidden = true;
    dashErrorBanner.hidden = true;

    try {
      const data = await apiFetch('/dashboard/summary');
      const counts = data.counts || {};

      document.getElementById('dTotal').textContent = counts.total ?? 0;
      document.getElementById('dSubmitted').textContent = counts.submitted ?? 0;
      document.getElementById('dInProgress').textContent = counts.in_progress ?? 0;
      document.getElementById('dAwaiting').textContent = counts.awaiting_verification ?? 0;
      document.getElementById('dResolved').textContent = counts.resolved ?? 0;
      document.getElementById('dReopened').textContent = counts.reopened ?? 0;
      document.getElementById('dVillages').textContent = data.total_villages ?? 0;

      const recent = data.recent_tickets || [];
      if (recent.length === 0) {
        dashEmpty.hidden = false;
        dashTableWrap.hidden = true;
      } else {
        dashEmpty.hidden = true;
        dashTableBody.innerHTML = '';
        for (const item of recent) {
          const tr = document.createElement('tr');
          tr.innerHTML = `
            <td><strong>${item.ticket_id}</strong></td>
            <td>${t(`report.cat.${item.category}`, item.category)}</td>
            <td>${item.village_name}</td>
            <td><span class="status-badge status-${item.status}">${t(`status.${item.status}`, item.status)}</span></td>
            <td>${new Date(item.created_at).toLocaleDateString()}</td>
            <td><a class="btn btn-secondary" href="/track.html?id=${encodeURIComponent(item.ticket_id)}">${t('admin.viewBtn', 'View')}</a></td>
          `;
          dashTableBody.appendChild(tr);
        }
        dashTableWrap.hidden = false;
      }

      dashLoading.hidden = true;
    } catch (err) {
      dashLoading.hidden = true;
      dashErrorBanner.hidden = false;
      dashErrorText.textContent = err.message;
    }
  }

  dashRetryBtn.addEventListener('click', loadDashboard);

  const toggleDashTickets = (e) => {
    e.preventDefault();
    dashContent.hidden = !dashContent.hidden;
    if (!dashContent.hidden) {
      dashContent.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  };
  document.getElementById('viewAllTopLink')?.addEventListener('click', toggleDashTickets);
  document.getElementById('viewAllTicketsTile')?.addEventListener('click', toggleDashTickets);

  await loadDashboard();

  // ---------- Section 2: News & Discovery (M7) ----------
  const homeNewsTabs = document.getElementById('homeNewsTabs');
  const homeNewsLoading = document.getElementById('homeNewsLoading');
  const homeNewsEmpty = document.getElementById('homeNewsEmpty');
  const homeNewsCards = document.getElementById('homeNewsCards');
  let homeNewsLevel = '';
  let homeNewsVillageId = null;

  async function loadHomeNews() {
    homeNewsLoading.hidden = false;
    homeNewsEmpty.hidden = true;
    homeNewsCards.innerHTML = '';

    const params = new URLSearchParams({ limit: '4', offset: '0' });
    if (homeNewsLevel) params.set('level', homeNewsLevel);
    if (homeNewsVillageId) params.set('villageId', String(homeNewsVillageId));

    try {
      const data = await apiFetch(`/news?${params.toString()}`);
      const items = data.news || [];
      homeNewsLoading.hidden = true;

      if (items.length === 0) {
        homeNewsEmpty.hidden = false;
        return;
      }

      for (const n of items) {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="level-badge">${t(`news.tab${n.level.charAt(0).toUpperCase()}${n.level.slice(1)}`, n.level)}</span>
            <small class="text-muted">${new Date(n.published_at).toLocaleDateString()}</small>
          </div>
          <h3 style="margin:0 0 0.25rem;font-size:1.05rem;">${n.title}</h3>
          <p class="text-muted" style="margin:0 0 0.5rem;font-size:0.85rem;">${n.place_name || ''}</p>
          <p style="margin:0;">${n.content.slice(0, 120)}${n.content.length > 120 ? '...' : ''}</p>
        `;
        homeNewsCards.appendChild(card);
      }
    } catch {
      homeNewsLoading.hidden = true;
      homeNewsEmpty.hidden = false;
    }
  }

  await createLocationSelect(document.getElementById('homeNewsVillagePicker'), {
    idPrefix: 'home-news-loc',
    required: false,
    onChange: (sel) => {
      homeNewsVillageId = sel.villageId;
      loadHomeNews();
    },
  });

  homeNewsTabs.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    homeNewsLevel = btn.dataset.level;
    homeNewsTabs.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    loadHomeNews();
  });

  await loadHomeNews();

  // ---------- Section 3: Success Stories & Achievements (M8) ----------
  const homeStoriesLoading = document.getElementById('homeStoriesLoading');
  const homeStoriesEmpty = document.getElementById('homeStoriesEmpty');
  const homeFeaturedBanner = document.getElementById('homeFeaturedBanner');
  const homeStoriesCards = document.getElementById('homeStoriesCards');

  async function loadHomeStories() {
    homeStoriesLoading.hidden = false;
    homeStoriesEmpty.hidden = true;
    homeFeaturedBanner.hidden = true;
    homeStoriesCards.innerHTML = '';

    try {
      const data = await apiFetch('/stories?limit=3&offset=0');
      homeStoriesLoading.hidden = true;

      if (data.featured) {
        const f = data.featured;
        homeFeaturedBanner.hidden = false;
        homeFeaturedBanner.innerHTML = `
          ${f.photo_path ? `<img src="${f.photo_path}" alt="${f.title}" />` : ''}
          <div>
            <span class="status-badge status-resolved">${t('stories.featuredBadge', 'Featured')}</span>
            <h3 style="margin:0.5rem 0 0.25rem;">${f.title}</h3>
            <p class="text-muted" style="margin:0 0 0.5rem;">${f.person_name} • ${f.village_name}</p>
            <p style="margin:0;">${f.description.slice(0, 160)}${f.description.length > 160 ? '...' : ''}</p>
          </div>
        `;
      }

      const list = data.stories || [];
      if (list.length === 0 && !data.featured) {
        homeStoriesEmpty.hidden = false;
        return;
      }

      for (const s of list) {
        const card = document.createElement('article');
        card.className = 'card';
        const typeLabel = s.type === 'achievement'
          ? t('stories.typeAchievement', 'Achievement')
          : t('stories.typeStory', 'Success Story');
        card.innerHTML = `
          ${s.photo_path ? `<img src="${s.photo_path}" alt="${s.title}" class="photo-preview-img" style="margin-bottom:0.5rem;width:100%;" />` : ''}
          <span class="level-badge">${typeLabel}</span>
          <h3 style="margin:0.5rem 0 0.25rem;font-size:1.05rem;">${s.title}</h3>
          <p class="text-muted" style="margin:0 0 0.5rem;font-size:0.85rem;">${s.person_name} • ${s.village_name}</p>
          <p style="margin:0;">${s.description.slice(0, 110)}${s.description.length > 110 ? '...' : ''}</p>
        `;
        homeStoriesCards.appendChild(card);
      }
    } catch {
      homeStoriesLoading.hidden = true;
      homeStoriesEmpty.hidden = false;
    }
  }

  await loadHomeStories();

  // Re-render dynamic sections when language changes in navbar
  window.addEventListener('gp:langchange', () => {
    loadDashboard();
    loadHomeNews();
    loadHomeStories();
  });
});
