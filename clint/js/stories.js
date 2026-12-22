import '/js/layout.js';
import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';

document.addEventListener('DOMContentLoaded', async () => {
  const featuredEl = document.getElementById('storiesFeaturedBanner');
  const tabsEl = document.getElementById('storiesTabs');
  const loadingEl = document.getElementById('storiesLoading');
  const emptyEl = document.getElementById('storiesEmpty');
  const gridEl = document.getElementById('storiesCardsGrid');

  const modal = document.getElementById('storyModal');
  const closeModalBtn = document.getElementById('closeStoryModalBtn');
  const modalType = document.getElementById('storyModalType');
  const modalTitle = document.getElementById('storyModalTitle');
  const modalPhoto = document.getElementById('storyModalPhoto');
  const modalMeta = document.getElementById('storyModalMeta');
  const modalScheme = document.getElementById('storyModalScheme');
  const modalDesc = document.getElementById('storyModalDesc');

  let activeType = '';

  function typeLabel(type) {
    return type === 'achievement'
      ? t('stories.typeAchievement', 'Achievement')
      : t('stories.typeStory', 'Success Story');
  }

  function openModal(item) {
    modalType.textContent = typeLabel(item.type);
    modalTitle.textContent = item.title;
    modalMeta.textContent = `${item.person_name} • ${item.village_name}, ${item.taluk_name} • ${new Date(item.story_date).toLocaleDateString()}`;
    if (item.scheme) {
      modalScheme.hidden = false;
      modalScheme.textContent = `${t('stories.schemeLabel', 'Scheme')}: ${item.scheme}`;
    } else {
      modalScheme.hidden = true;
    }
    if (item.photo_path) {
      modalPhoto.hidden = false;
      modalPhoto.src = item.photo_path;
    } else {
      modalPhoto.hidden = true;
    }
    modalDesc.textContent = item.description;
    modal.hidden = false;
  }

  async function loadStories() {
    loadingEl.hidden = false;
    emptyEl.hidden = true;
    gridEl.innerHTML = '';

    const params = new URLSearchParams({ limit: '24', offset: '0' });
    if (activeType) params.set('type', activeType);

    try {
      const data = await apiFetch(`/stories?${params.toString()}`);
      loadingEl.hidden = true;

      if (data.featured) {
        const f = data.featured;
        featuredEl.hidden = false;
        featuredEl.innerHTML = `
          ${f.photo_path ? `<img src="${f.photo_path}" alt="${f.title}" />` : ''}
          <div>
            <span class="status-badge status-resolved">${t('stories.featuredBadge', 'Featured')}</span>
            <h2 style="margin:0.5rem 0 0.25rem;">${f.title}</h2>
            <p class="text-muted" style="margin:0 0 0.5rem;">${f.person_name} • ${f.village_name}</p>
            <p style="margin:0 0 0.75rem;">${f.description.slice(0, 180)}${f.description.length > 180 ? '...' : ''}</p>
            <button type="button" class="btn btn-primary read-featured-btn">${t('stories.readStory', 'Read Story')}</button>
          </div>
        `;
        featuredEl.querySelector('.read-featured-btn').addEventListener('click', () => openModal(f));
      } else {
        featuredEl.hidden = true;
      }

      const items = data.stories || [];
      if (items.length === 0) {
        emptyEl.hidden = false;
        return;
      }

      for (const s of items) {
        const card = document.createElement('article');
        card.className = 'card';
        card.innerHTML = `
          ${s.photo_path ? `<img src="${s.photo_path}" alt="${s.title}" class="photo-preview-img" style="margin-bottom:0.5rem;width:100%;" />` : ''}
          <span class="level-badge">${typeLabel(s.type)}</span>
          <h3 style="margin:0.5rem 0 0.25rem;font-size:1.05rem;">${s.title}</h3>
          <p class="text-muted" style="margin:0 0 0.5rem;font-size:0.85rem;">${s.person_name} • ${s.village_name}</p>
          <p style="margin:0 0 0.75rem;">${s.description.slice(0, 120)}${s.description.length > 120 ? '...' : ''}</p>
          <button type="button" class="btn btn-secondary read-story-btn">${t('stories.readStory', 'Read Story')}</button>
        `;
        card.querySelector('.read-story-btn').addEventListener('click', () => openModal(s));
        gridEl.appendChild(card);
      }
    } catch {
      loadingEl.hidden = true;
      emptyEl.hidden = false;
    }
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn) return;
    activeType = btn.dataset.type;
    tabsEl.querySelectorAll('.tab-btn').forEach((b) => b.classList.toggle('is-active', b === btn));
    loadStories();
  });

  closeModalBtn.addEventListener('click', () => { modal.hidden = true; });
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.hidden = true; });

  window.addEventListener('gp:langchange', () => {
    loadStories();
  });

  await loadStories();
});
