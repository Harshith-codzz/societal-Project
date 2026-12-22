import '/js/layout.js';
import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';
import { createLocationSelect } from '/js/locationSelect.js';

const PAGE_SIZE = 9;

document.addEventListener('DOMContentLoaded', async () => {
  const tabsEl = document.getElementById('newsTabs');
  const clearVillageBtn = document.getElementById('clearNewsVillageBtn');
  const loadingEl = document.getElementById('newsLoading');
  const emptyEl = document.getElementById('newsEmpty');
  const gridEl = document.getElementById('newsCardsGrid');
  const loadMoreBtn = document.getElementById('newsLoadMoreBtn');

  const modal = document.getElementById('newsModal');
  const closeModalBtn = document.getElementById('closeNewsModalBtn');
  const modalLevel = document.getElementById('newsModalLevel');
  const modalTitle = document.getElementById('newsModalTitle');
  const modalMeta = document.getElementById('newsModalMeta');
  const modalContent = document.getElementById('newsModalContent');

  let activeLevel = '';
  let activeVillageId = null;
  let offset = 0;

  const locCtrl = await createLocationSelect(document.getElementById('newsVillagePicker'), {
    idPrefix: 'news-loc',
    required: false,
    onChange: (sel) => {
      activeVillageId = sel.villageId;
      loadNews(true);
    },
  });

  clearVillageBtn.addEventListener('click', () => {
    locCtrl.reset();
    activeVillageId = null;
    loadNews(true);
  });

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    activeLevel = btn.dataset.level;
    tabsEl.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    loadNews(true);
  });

  function levelLabel(level) {
    return t(`news.tab${level.charAt(0).toUpperCase()}${level.slice(1)}`, level);
  }

  async function loadNews(reset = false) {
    if (reset) {
      offset = 0;
      gridEl.innerHTML = '';
    }
    loadingEl.hidden = false;
    emptyEl.hidden = true;
    loadMoreBtn.hidden = true;

    const params = new URLSearchParams({
      limit: String(PAGE_SIZE),
      offset: String(offset),
    });
    if (activeLevel) params.set('level', activeLevel);
    if (activeVillageId) params.set('villageId', String(activeVillageId));

    try {
      const data = await apiFetch(`/news?${params.toString()}`);
      const items = data.news || [];
      loadingEl.hidden = true;

      if (items.length === 0 && offset === 0) {
        emptyEl.hidden = false;
        return;
      }

      for (const n of items) {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          <div style="display:flex;justify-content:space-between;gap:0.5rem;align-items:center;margin-bottom:0.5rem;">
            <span class="level-badge">${levelLabel(n.level)}</span>
            <small class="text-muted">${new Date(n.published_at).toLocaleDateString()}</small>
          </div>
          <h3 style="margin:0 0 0.25rem;font-size:1.05rem;">${n.title}</h3>
          <p class="text-muted" style="margin:0 0 0.5rem;font-size:0.85rem;">${n.place_name || ''}</p>
          <p style="margin:0 0 0.75rem;">${n.content.slice(0, 140)}${n.content.length > 140 ? '...' : ''}</p>
          <button type="button" class="btn btn-secondary read-more-btn">${t('news.readMore', 'Read More')}</button>
        `;
        card.querySelector('.read-more-btn').addEventListener('click', () => {
          modalLevel.textContent = levelLabel(n.level);
          modalTitle.textContent = n.title;
          modalMeta.textContent = `${n.place_name || ''} • ${new Date(n.published_at).toLocaleString()}`;
          modalContent.textContent = n.content;
          modal.hidden = false;
        });
        gridEl.appendChild(card);
      }

      offset += items.length;
      loadMoreBtn.hidden = items.length < PAGE_SIZE;
    } catch {
      loadingEl.hidden = true;
      if (offset === 0) emptyEl.hidden = false;
    }
  }

  loadMoreBtn.addEventListener('click', () => loadNews(false));
  closeModalBtn.addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });

  window.addEventListener('gp:langchange', () => {
    loadNews(true);
  });

  await loadNews(true);
});
