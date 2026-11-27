'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { normalizeIngredient, normalizeIngredientsList } = require('../lib/ingredients');
const { matchRecipes } = require('../lib/matching');

const SAMPLE_RECIPES = [
  {
    id: 'test-pasta',
    name: 'Test Tomato Pasta',
    description: 'Simple pasta.',
    imageUrl: 'https://example.com/pasta.jpg',
    prepTimeMinutes: 5,
    cookTimeMinutes: 10,
    servings: 2,
    mealType: 'Dinner',
    cuisine: 'Italian',
    dietaryTags: ['Vegetarian'],
    ingredients: [
      { name: 'pasta', displayName: 'Pasta', quantity: '200', unit: 'g', required: true },
      { name: 'tomato', displayName: 'Tomatoes', quantity: '2', unit: 'medium', required: true },
      { name: 'garlic', displayName: 'Garlic', quantity: '2', unit: 'cloves', required: true },
      { name: 'basil', displayName: 'Basil', quantity: '1', unit: 'handful', required: true },
      { name: 'olive oil', displayName: 'Olive oil', quantity: '1', unit: 'tbsp', required: true },
      { name: 'parmesan', displayName: 'Parmesan', quantity: '2', unit: 'tbsp', required: false },
    ],
    instructions: ['Cook pasta.', 'Toss with sauce.'],
  },
  {
    id: 'test-eggs',
    name: 'Quick Omelette',
    description: 'Simple eggs.',
    imageUrl: 'https://example.com/eggs.jpg',
    prepTimeMinutes: 3,
    cookTimeMinutes: 5,
    servings: 1,
    mealType: 'Breakfast',
    cuisine: 'American',
    dietaryTags: ['Vegetarian'],
    ingredients: [
      { name: 'egg', displayName: 'Eggs', quantity: '2', unit: 'large', required: true },
      { name: 'cheese', displayName: 'Cheese', quantity: '1/4', unit: 'cup', required: true },
    ],
    instructions: ['Whisk eggs.', 'Cook in skillet.'],
  },
];

test('normalizes whitespace, casing, aliases, and duplicates', () => {
  assert.equal(normalizeIngredient('  Tomatoes '), 'tomato');
  assert.equal(normalizeIngredient('Scallions'), 'green onion');
  assert.equal(normalizeIngredient('Garbanzo Beans'), 'chickpea');
  assert.equal(normalizeIngredient('Capsicum'), 'bell pepper');
  assert.equal(normalizeIngredient('Coriander Leaves'), 'cilantro');

  const deduped = normalizeIngredientsList(['Tomatoes', 'tomato', '  EGGS  ', 'egg']);
  assert.deepEqual(deduped, ['tomato', 'egg']);
});

test('calculates exact and partial match percentages ignoring optional ingredients', () => {
  const fourOfFive = matchRecipes(['spaghetti', 'tomatoes', 'garlic', 'fresh basil'], SAMPLE_RECIPES);
  assert.equal(fourOfFive.count, 1);
  assert.equal(fourOfFive.recipes[0].matchPercentage, 80);
  assert.deepEqual(fourOfFive.recipes[0].missingIngredients, ['olive oil']);
  assert.equal(fourOfFive.recipes[0].isExactMatch, false);

  const fiveOfFive = matchRecipes(['pasta', 'tomato', 'garlic', 'basil', 'olive oil'], SAMPLE_RECIPES);
  assert.equal(fiveOfFive.recipes[0].matchPercentage, 100);
  assert.equal(fiveOfFive.recipes[0].isExactMatch, true);
});

test('returns empty list when no ingredients overlap', () => {
  const none = matchRecipes(['mango', 'cinnamon'], SAMPLE_RECIPES);
  assert.equal(none.count, 0);
  assert.deepEqual(none.recipes, []);
});

test('ranks exact matches first, then higher match percentage, fewer missing, shorter time', () => {
  const ranked = matchRecipes(['egg', 'cheese', 'pasta', 'tomato'], SAMPLE_RECIPES);
  assert.equal(ranked.count, 2);
  assert.equal(ranked.recipes[0].id, 'test-eggs');
  assert.equal(ranked.recipes[0].matchPercentage, 100);
  assert.equal(ranked.recipes[1].id, 'test-pasta');
  assert.equal(ranked.recipes[1].matchPercentage, 40);
});
