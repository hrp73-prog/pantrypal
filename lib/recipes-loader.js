'use strict';

const fs = require('node:fs');
const path = require('node:path');

const RECIPE_FILES = [
  'recipes.json',
  'recipes-world.json',
  'recipes-allergen-free.json',
];

/**
 * Load and combine all curated server recipe JSON catalogs from the data/ directory.
 * @param {string} [dataDir]
 * @returns {Array<object>}
 */
function loadAllRecipes(dataDir = path.join(__dirname, '..', 'data')) {
  const combined = [];
  for (const filename of RECIPE_FILES) {
    const filePath = path.join(dataDir, filename);
    if (!fs.existsSync(filePath)) continue;
    const chunk = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    if (Array.isArray(chunk)) {
      combined.push(...chunk);
    }
  }
  return combined;
}

module.exports = {
  RECIPE_FILES,
  loadAllRecipes,
};
