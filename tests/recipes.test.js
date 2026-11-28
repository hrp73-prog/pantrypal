'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const { CATEGORY_BY_INGREDIENT, normalizeIngredient } = require('../lib/ingredients');

const recipesPath = path.join(__dirname, '..', 'data', 'recipes.json');
const recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));

test('recipe dataset contains 40-60 valid unique records and distinct HTTPS image URLs', () => {
  assert.ok(Array.isArray(recipes));
  assert.ok(
    recipes.length >= 40 && recipes.length <= 60,
    `Expected between 40 and 60 recipes, found ${recipes.length}`
  );

  const ids = new Set();
  const imageUrls = new Set();

  for (const recipe of recipes) {
    assert.ok(recipe.id && typeof recipe.id === 'string');
    assert.equal(ids.has(recipe.id), false, `Duplicate recipe id: ${recipe.id}`);
    ids.add(recipe.id);

    assert.ok(recipe.name && typeof recipe.name === 'string');
    assert.ok(recipe.description && typeof recipe.description === 'string');
    assert.ok(['Breakfast', 'Lunch', 'Dinner', 'Snack'].includes(recipe.mealType), `Unexpected mealType in ${recipe.id}`);
    assert.ok(recipe.cuisine && typeof recipe.cuisine === 'string');
    assert.ok(Number.isInteger(recipe.prepTimeMinutes) && recipe.prepTimeMinutes >= 0);
    assert.ok(Number.isInteger(recipe.cookTimeMinutes) && recipe.cookTimeMinutes >= 0);
    assert.ok(Number.isInteger(recipe.servings) && recipe.servings >= 1);
    assert.ok(Array.isArray(recipe.instructions) && recipe.instructions.length >= 2);
    assert.ok(typeof recipe.imageUrl === 'string' && recipe.imageUrl.startsWith('https://'));
    assert.equal(imageUrls.has(recipe.imageUrl), false, `Duplicate imageUrl in ${recipe.id}`);
    imageUrls.add(recipe.imageUrl);

    const requiredIngredients = (recipe.ingredients || []).filter((item) => item.required !== false);
    assert.ok(requiredIngredients.length >= 2, `Recipe ${recipe.id} must have required ingredients`);

    for (const ing of recipe.ingredients) {
      assert.ok(ing.name && typeof ing.name === 'string');
      assert.equal(
        normalizeIngredient(ing.name),
        ing.name,
        `Dataset ingredient "${ing.name}" in "${recipe.id}" should already be canonical`
      );
      assert.ok(
        Object.hasOwn(CATEGORY_BY_INGREDIENT, ing.name),
        `Ingredient "${ing.name}" in "${recipe.id}" is missing from CATEGORY_BY_INGREDIENT`
      );
      assert.ok(ing.displayName && typeof ing.displayName === 'string');
    }
  }
});
