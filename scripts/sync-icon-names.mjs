#!/usr/bin/env node
/**
 * sync-icon-names.mjs
 *
 * Regenerates:
 *   - scripts/icon-names.json
 *   - data/icons-names-categories.json
 * from data/icon-data.json (supporting both `icons.categories` + `logos.logos`
 * and legacy `categories` layouts).
 *
 * Called automatically at the start of `npm run build` and `npm run sync:icons`.
 */

import { readFileSync, writeFileSync } from 'fs';
import { resolve, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_PATH = resolve(__dirname, '../data/icon-data.json');
const OUT_NAMES_PATH = resolve(__dirname, 'icon-names.json');
const OUT_CATS_PATH = resolve(__dirname, '../data/icons-names-categories.json');

function toPascalCase(str) {
  return str.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('');
}

const data = JSON.parse(readFileSync(DATA_PATH, 'utf-8'));

const nameMap = {};
const nameCategories = [];
const seenKebab = new Set();
const pascalLowerSet = new Set();

function addEntry(catKey, rawKey, item, isLogo = false) {
  let kebab = rawKey;
  if (isLogo && seenKebab.has(kebab)) {
    kebab = `${kebab}-logo`;
  }
  if (seenKebab.has(kebab)) return;
  seenKebab.add(kebab);

  let pascal = toPascalCase(kebab);
  if (pascalLowerSet.has(pascal.toLowerCase())) {
    pascal += toPascalCase(catKey);
  }
  pascalLowerSet.add(pascal.toLowerCase());

  nameMap[kebab] = pascal;
  nameCategories.push({ name: kebab, category: catKey });
}

const iconCats = data.icons?.categories || data.categories || {};
for (const [catKey, catData] of Object.entries(iconCats)) {
  const iconsObj = catData && typeof catData === 'object' && catData.icons ? catData.icons : catData;
  if (!iconsObj || typeof iconsObj !== 'object') continue;
  for (const [iconKey, icon] of Object.entries(iconsObj)) {
    addEntry(catKey, iconKey, icon, false);
  }
}

const logosObj = data.logos?.logos || {};
for (const [logoKey, logo] of Object.entries(logosObj)) {
  const slug = logo?.slug || logoKey;
  addEntry('logos', slug, logo, true);
}

const sortedNames = Object.fromEntries(
  Object.entries(nameMap).sort(([a], [b]) => a.localeCompare(b))
);
nameCategories.sort((a, b) => a.name.localeCompare(b.name));

writeFileSync(OUT_NAMES_PATH, JSON.stringify(sortedNames, null, 2) + '\n', 'utf-8');
writeFileSync(OUT_CATS_PATH, JSON.stringify(nameCategories, null, 2) + '\n', 'utf-8');

const count = Object.keys(sortedNames).length;
console.log(`sync-icon-names: wrote ${count} entries to scripts/icon-names.json and data/icons-names-categories.json`);
