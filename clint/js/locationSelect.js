import { apiFetch } from '/js/api.js';
import { t } from '/js/i18n.js';

/**
 * Picks the localized place name (name_kn, name_hi) when available,
 * falling back to the English name.
 */
function getLocalizedPlaceName(item) {
  const lang = localStorage.getItem('gp_lang') || 'en';
  if (lang === 'kn' && item.name_kn) return item.name_kn;
  if (lang === 'hi' && item.name_hi) return item.name_hi;
  return item.name;
}

/**
 * Reusable cascading location selector: Taluk -> Gram Panchayat -> Village.
 *
 * @param {HTMLElement} container - DOM element where the 3 dropdowns will be rendered
 * @param {Object} options
 * @param {boolean} [options.required=true] - Whether fields are required in a form
 * @param {string} [options.idPrefix='loc'] - Prefix for element IDs to avoid collisions
 * @param {Function} [options.onChange] - Callback receiving { talukId, gramId, villageId, village }
 * @returns {Promise<Object>} Controller with getSelectedVillageId(), getSelection(), reset()
 */
export async function createLocationSelect(container, options = {}) {
  const {
    required = true,
    idPrefix = 'loc',
    onChange = null,
  } = options;

  const reqAttr = required ? 'required' : '';
  const talukElId = `${idPrefix}-taluk`;
  const gramElId = `${idPrefix}-gram`;
  const villageElId = `${idPrefix}-village`;

  container.innerHTML = `
    <div class="location-select-grid">
      <div class="form-group">
        <label for="${talukElId}" data-i18n="location.taluk">Taluk</label>
        <select id="${talukElId}" name="taluk_id" ${reqAttr}>
          <option value="" data-i18n="location.selectTaluk">Select Taluk</option>
        </select>
      </div>
      <div class="form-group">
        <label for="${gramElId}" data-i18n="location.gram">Gram Panchayat</label>
        <select id="${gramElId}" name="gram_id" disabled ${reqAttr}>
          <option value="" data-i18n="location.selectGram">Select Gram Panchayat</option>
        </select>
      </div>
      <div class="form-group">
        <label for="${villageElId}" data-i18n="location.village">Village</label>
        <select id="${villageElId}" name="village_id" disabled ${reqAttr}>
          <option value="" data-i18n="location.selectVillage">Select Village</option>
        </select>
      </div>
    </div>
    <p id="${idPrefix}-error" class="alert alert-error" hidden></p>
  `;

  const talukSelect = document.getElementById(talukElId);
  const gramSelect = document.getElementById(gramElId);
  const villageSelect = document.getElementById(villageElId);
  const errorEl = document.getElementById(`${idPrefix}-error`);

  let taluksCache = [];
  let gramsCache = [];
  let villagesCache = [];

  function showError(msg) {
    if (!msg) {
      errorEl.hidden = true;
      errorEl.textContent = '';
    } else {
      errorEl.hidden = false;
      errorEl.textContent = msg;
    }
  }

  function fillSelect(selectEl, items, placeholderKey, placeholderText) {
    const previousValue = selectEl.value;
    selectEl.innerHTML = `<option value="" data-i18n="${placeholderKey}">${placeholderText}</option>`;
    for (const item of items) {
      const opt = document.createElement('option');
      opt.value = String(item.id);
      opt.textContent = getLocalizedPlaceName(item);
      selectEl.appendChild(opt);
    }
    if (previousValue && items.some((i) => String(i.id) === previousValue)) {
      selectEl.value = previousValue;
    }
  }

  function getSelection() {
    const talukId = talukSelect.value ? Number(talukSelect.value) : null;
    const gramId = gramSelect.value ? Number(gramSelect.value) : null;
    const villageId = villageSelect.value ? Number(villageSelect.value) : null;
    const village = villagesCache.find((v) => v.id === villageId) || null;
    return { talukId, gramId, villageId, village };
  }

  function notifyChange() {
    const selection = getSelection();
    if (typeof onChange === 'function') {
      onChange(selection);
    }
    container.dispatchEvent(new CustomEvent('locationchange', { detail: selection }));
  }

  // Load taluks on init
  try {
    showError('');
    const data = await apiFetch('/taluks');
    taluksCache = data.taluks || [];
    fillSelect(talukSelect, taluksCache, 'location.selectTaluk', 'Select Taluk');
  } catch (err) {
    showError(t('location.errLoadTaluks', 'Could not load taluks.'));
  }

  // When taluk changes -> load grams and reset villages
  talukSelect.addEventListener('change', async () => {
    const talukId = talukSelect.value;
    gramsCache = [];
    villagesCache = [];
    fillSelect(gramSelect, [], 'location.selectGram', 'Select Gram Panchayat');
    fillSelect(villageSelect, [], 'location.selectVillage', 'Select Village');
    gramSelect.disabled = true;
    villageSelect.disabled = true;

    if (!talukId) {
      notifyChange();
      return;
    }

    try {
      showError('');
      const data = await apiFetch(`/taluks/${talukId}/grams`);
      gramsCache = data.grams || [];
      fillSelect(gramSelect, gramsCache, 'location.selectGram', 'Select Gram Panchayat');
      gramSelect.disabled = gramsCache.length === 0;
    } catch (err) {
      showError(t('location.errLoadGrams', 'Could not load gram panchayats.'));
    }
    notifyChange();
  });

  // When gram changes -> load villages
  gramSelect.addEventListener('change', async () => {
    const gramId = gramSelect.value;
    villagesCache = [];
    fillSelect(villageSelect, [], 'location.selectVillage', 'Select Village');
    villageSelect.disabled = true;

    if (!gramId) {
      notifyChange();
      return;
    }

    try {
      showError('');
      const data = await apiFetch(`/grams/${gramId}/villages`);
      villagesCache = data.villages || [];
      fillSelect(villageSelect, villagesCache, 'location.selectVillage', 'Select Village');
      villageSelect.disabled = villagesCache.length === 0;
    } catch (err) {
      showError(t('location.errLoadVillages', 'Could not load villages.'));
    }
    notifyChange();
  });

  villageSelect.addEventListener('change', () => {
    notifyChange();
  });

  // Update place names if user switches language in the navbar
  window.addEventListener('gp:langchange', () => {
    fillSelect(talukSelect, taluksCache, 'location.selectTaluk', 'Select Taluk');
    if (gramsCache.length) {
      fillSelect(gramSelect, gramsCache, 'location.selectGram', 'Select Gram Panchayat');
    }
    if (villagesCache.length) {
      fillSelect(villageSelect, villagesCache, 'location.selectVillage', 'Select Village');
    }
  });

  return {
    getSelectedVillageId: () => (villageSelect.value ? Number(villageSelect.value) : null),
    getSelection,
    reset: () => {
      talukSelect.value = '';
      gramsCache = [];
      villagesCache = [];
      fillSelect(gramSelect, [], 'location.selectGram', 'Select Gram Panchayat');
      fillSelect(villageSelect, [], 'location.selectVillage', 'Select Village');
      gramSelect.disabled = true;
      villageSelect.disabled = true;
      notifyChange();
    },
  };
}
