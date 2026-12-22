const fs = require('fs');
const path = require('path');

const LOCALES_DIR = path.join(__dirname, '..', 'client', 'locales');
const LANGS = ['en', 'kn', 'hi'];

const dictionaries = {};
const allKeys = new Set();

for (const lang of LANGS) {
  const filePath = path.join(LOCALES_DIR, `${lang}.json`);
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  dictionaries[lang] = data;
  for (const key of Object.keys(data)) {
    allKeys.add(key);
  }
}

let hasMissing = false;

for (const lang of LANGS) {
  const missing = [...allKeys].filter((k) => !(k in dictionaries[lang]) || !dictionaries[lang][k]);
  if (missing.length > 0) {
    hasMissing = true;
    console.error(`[${lang}.json] Missing ${missing.length} key(s):`, missing.join(', '));
  } else {
    console.log(`[${lang}.json] OK (${Object.keys(dictionaries[lang]).length} keys)`);
  }
}

// Also check all data-i18n attributes in client/*.html
const CLIENT_DIR = path.join(__dirname, '..', 'client');
const htmlFiles = fs.readdirSync(CLIENT_DIR).filter((f) => f.endsWith('.html') && f !== 'location-test.html');
const missingHtmlKeys = [];

for (const file of htmlFiles) {
  const html = fs.readFileSync(path.join(CLIENT_DIR, file), 'utf8');
  const matches = html.matchAll(/data-i18n(?:-[a-z-]+)?="([^"]+)"/g);
  for (const m of matches) {
    const key = m[1];
    if (!allKeys.has(key)) {
      missingHtmlKeys.push(`${file}: ${key}`);
    }
  }
}

if (missingHtmlKeys.length > 0) {
  hasMissing = true;
  console.error('HTML data-i18n keys missing from locale files:', missingHtmlKeys);
} else {
  console.log(`HTML data-i18n audit OK across ${htmlFiles.length} pages.`);
}

if (hasMissing) {
  process.exit(1);
}
console.log('All locale files and HTML keys are complete!');
