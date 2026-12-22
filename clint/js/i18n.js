/**
 * Simple i18n helper that loads /locales/<lang>.json and translates
 * elements with [data-i18n], [data-i18n-placeholder], or [data-i18n-aria-label].
 */
const SUPPORTED_LANGS = ['en', 'kn', 'hi'];
let currentDict = {};

export function getCurrentLang() {
  const saved = localStorage.getItem('gp_lang') || 'en';
  return SUPPORTED_LANGS.includes(saved) ? saved : 'en';
}

export function t(key, fallback = '') {
  return currentDict[key] || fallback || key;
}

export async function applyTranslations(lang = getCurrentLang()) {
  const safeLang = SUPPORTED_LANGS.includes(lang) ? lang : 'en';
  document.documentElement.lang = safeLang;

  try {
    const res = await fetch(`/locales/${safeLang}.json`);
    if (res.ok) {
      currentDict = await res.json();
    }
  } catch (err) {
    console.warn('Could not load locale file:', err);
  }

  document.querySelectorAll('[data-i18n]').forEach((el) => {
    const key = el.getAttribute('data-i18n');
    if (currentDict[key]) {
      el.textContent = currentDict[key];
    }
  });

  document.querySelectorAll('[data-i18n-placeholder]').forEach((el) => {
    const key = el.getAttribute('data-i18n-placeholder');
    if (currentDict[key]) {
      el.setAttribute('placeholder', currentDict[key]);
    }
  });

  document.querySelectorAll('[data-i18n-aria-label]').forEach((el) => {
    const key = el.getAttribute('data-i18n-aria-label');
    if (currentDict[key]) {
      el.setAttribute('aria-label', currentDict[key]);
    }
  });
}
