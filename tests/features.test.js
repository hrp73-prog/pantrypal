'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const app = require('../server');
const { browseRecipes, matchRecipes, recipeMatchesRules } = require('../lib/matching');
const { loadAllRecipes } = require('../lib/recipes-loader');
const { validateMatchRequest } = require('../lib/validation');

const recipes = loadAllRecipes();

function startTestServer() {
  return new Promise((resolve) => {
    const server = http.createServer(app);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      resolve({ server, baseUrl: `http://127.0.0.1:${addr.port}` });
    });
  });
}

test('GET /api/recipes searches directly by name such as Paneer Tikka Masala and filters rules/allergens', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const paneerRes = await fetch(`${baseUrl}/api/recipes?q=paneer`);
    assert.equal(paneerRes.status, 200);
    const paneerData = await paneerRes.json();
    assert.ok(paneerData.count >= 1);
    assert.ok(paneerData.recipes.some((r) => r.id === 'paneer-tikka-masala'));

    const afRes = await fetch(
      `${baseUrl}/api/recipes?excludeAllergens=dairy,eggs,gluten,peanuts,tree-nuts,soy,fish,shellfish,sesame`
    );
    assert.equal(afRes.status, 200);
    const afData = await afRes.json();
    assert.ok(afData.count >= 25);
    assert.ok(afData.recipes.every((r) => r.allergens.length === 0));

    const ruleRes = await fetch(
      `${baseUrl}/api/recipes?mustInclude=chickpeas&mustExclude=dairy`
    );
    assert.equal(ruleRes.status, 200);
    const ruleData = await ruleRes.json();
    assert.ok(ruleData.count >= 1);
    assert.ok(
      ruleData.recipes.every((r) =>
        r.ingredients.some((ing) => ing.name === 'chickpea')
      )
    );
    assert.ok(ruleData.recipes.every((r) => !r.allergens.includes('dairy')));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/ingredients returns recipeSummaries and allergens metadata', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/ingredients`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(Array.isArray(data.recipeSummaries));
    assert.ok(data.recipeSummaries.length >= 90);
    const paneerSummary = data.recipeSummaries.find((s) => s.id === 'paneer-tikka-masala');
    assert.ok(paneerSummary);
    assert.ok(typeof paneerSummary.imageUrl === 'string' && paneerSummary.imageUrl.startsWith('https://'));
    assert.ok(typeof paneerSummary.imageAlt === 'string' && paneerSummary.imageAlt.length > 0);
    assert.equal(data.allergens.dairy, 'Dairy-Free');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/recipes/match enforces mustInclude, mustExclude, excludeAllergens and rejects bad rule payloads', async () => {
  const { server, baseUrl } = await startTestServer();
  try {
    const res = await fetch(`${baseUrl}/api/recipes/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ingredients: ['tomatoes', 'onion', 'garlic', 'rice', 'paneer', 'chicken'],
        mustInclude: ['paneer'],
        mustExclude: ['chicken'],
      }),
    });
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.recipes.some((r) => r.id === 'paneer-tikka-masala'));
    assert.ok(data.recipes.every((r) => r.requiredIngredients.includes('paneer')));
    assert.ok(data.recipes.every((r) => !r.requiredIngredients.includes('chicken')));

    const badAllergen = await fetch(`${baseUrl}/api/recipes/match`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        ingredients: ['tomatoes'],
        excludeAllergens: ['kryptonite'],
      }),
    });
    assert.equal(badAllergen.status, 400);
    const badJson = await badAllergen.json();
    assert.equal(badJson.error.code, 'INVALID_ALLERGEN_FILTER');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('recipeMatchesRules handles food group exclusions and validation catches non-array rules', () => {
  const matchRes = matchRecipes(['tomatoes', 'pasta', 'garlic'], recipes, {
    mustExclude: ['dairy'],
  });
  assert.ok(matchRes.recipes.every((r) => !r.allergens.includes('dairy')));
  assert.ok(recipeMatchesRules(recipes[0], {}));

  const badRule = validateMatchRequest({ ingredients: ['pasta'], mustInclude: 'garlic' });
  assert.equal(badRule.ok, false);
  assert.equal(badRule.code, 'INVALID_FILTER_RULE');

  const browse = browseRecipes(recipes, { q: 'Paneer Tikka Masala', pantryIngredients: ['paneer'] });
  assert.ok(browse.recipes.length >= 1);
  assert.equal(browse.recipes[0].id, 'paneer-tikka-masala');
});

test('storage module persists mustInclude, mustExclude, excludeAllergens, targetServings, and allergenFreeOnly', async () => {
  const storageUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'storage.js')).href;
  const { loadAppState, saveAppState, STORAGE_KEY } = await import(storageUrl);

  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k),
  };

  const saved = saveAppState(
    {
      theme: 'dark',
      pantry: ['Paneer', 'Tomatoes'],
      mustInclude: ['garlic'],
      mustExclude: ['peanuts'],
      excludeAllergens: ['peanuts', 'dairy'],
      targetServings: 6,
      filters: {
        sortBy: 'quickest',
        vegetarianOnly: true,
        veganOnly: false,
        exactOnly: false,
        allergenFreeOnly: false,
      },
      grocery: [],
      favoriteIds: ['paneer-tikka-masala'],
      checkedSteps: {},
    },
    mockStorage
  );
  assert.equal(saved.ok, true);
  assert.ok(mem.has(STORAGE_KEY));

  const loaded = loadAppState(mockStorage);
  assert.equal(loaded.state.theme, 'dark');
  assert.deepEqual(loaded.state.mustInclude, ['garlic']);
  assert.deepEqual(loaded.state.mustExclude, ['peanuts']);
  assert.deepEqual(loaded.state.excludeAllergens, ['peanuts', 'dairy']);
  assert.equal(loaded.state.targetServings, 6);
  assert.equal(loaded.state.filters.allergenFreeOnly, false);

  saveAppState({ theme: 'invalid-theme', pantry: [] }, mockStorage);
  const sanitizedThemeLoad = loadAppState(mockStorage);
  assert.equal(sanitizedThemeLoad.state.theme, null);
});
