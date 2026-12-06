'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { ALLERGEN_LIST, CATEGORY_BY_INGREDIENT, getRecipeAllergens, normalizeIngredient } = require('../lib/ingredients');
const { loadAllRecipes } = require('../lib/recipes-loader');

const recipes = loadAllRecipes();

test('recipe dataset contains valid unique records, allergen metadata, and full non-abbreviated steps', () => {
  assert.ok(Array.isArray(recipes));
  assert.ok(
    recipes.length >= 90 && recipes.length <= 150,
    `Expected between 90 and 150 recipes, found ${recipes.length}`
  );

  const ids = new Set();
  const imageUrls = new Set();
  const validAllergens = new Set(ALLERGEN_LIST);
  let allergenFreeCount = 0;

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
    assert.ok(
      Array.isArray(recipe.instructions) && recipe.instructions.length >= 5,
      `Recipe ${recipe.id} should have full 5+ step instructions, found ${recipe.instructions?.length}`
    );
    assert.ok(Array.isArray(recipe.allergens), `Recipe ${recipe.id} missing allergens array`);
    for (const a of recipe.allergens) {
      assert.ok(validAllergens.has(a), `Unknown allergen "${a}" in ${recipe.id}`);
    }
    const derivedFromIngredients = getRecipeAllergens({ ingredients: recipe.ingredients });
    for (const expectedAllergen of derivedFromIngredients) {
      assert.ok(
        recipe.allergens.includes(expectedAllergen),
        `Recipe ${recipe.id} is missing ingredient-derived allergen "${expectedAllergen}"`
      );
    }
    if (recipe.allergens.length === 0) {
      allergenFreeCount += 1;
    }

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

  assert.ok(ids.has('paneer-tikka-masala'), 'Expected Paneer Tikka Masala in dataset');
  assert.ok(allergenFreeCount >= 25, `Expected >= 25 Top-9 Allergen-Free recipes, found ${allergenFreeCount}`);
});
