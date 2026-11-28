'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const app = require('../server');

let server;
let baseUrl;

test.before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

test.after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('GET /api/health returns 200 and recipeCount', async () => {
  const res = await fetch(`${baseUrl}/api/health`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.equal(data.ok, true);
  assert.equal(data.author, 'hrp73');
  assert.ok(data.recipeCount >= 12);
});

test('POST /api/recipes/match returns real matches for valid ingredients', async () => {
  const res = await fetch(`${baseUrl}/api/recipes/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ingredients: ['pasta', 'tomatoes', 'garlic', 'spinach'] }),
  });
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.deepEqual(data.ingredients, ['pasta', 'tomato', 'garlic', 'spinach']);
  assert.ok(data.count >= 1);
  assert.ok(Array.isArray(data.recipes[0].instructions));
  assert.ok(Array.isArray(data.recipes[0].missingIngredients));
});

test('POST /api/recipes/match rejects empty, invalid, malformed, oversized, and non-JSON requests', async () => {
  const emptyRes = await fetch(`${baseUrl}/api/recipes/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ingredients: [] }),
  });
  assert.equal(emptyRes.status, 400);
  const emptyJson = await emptyRes.json();
  assert.equal(emptyJson.error.code, 'EMPTY_INGREDIENTS');

  const malformedRes = await fetch(`${baseUrl}/api/recipes/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: '{bad json',
  });
  assert.equal(malformedRes.status, 400);
  const malformedJson = await malformedRes.json();
  assert.equal(malformedJson.error.code, 'MALFORMED_JSON');

  const wrongTypeRes = await fetch(`${baseUrl}/api/recipes/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain' },
    body: 'pasta',
  });
  assert.equal(wrongTypeRes.status, 415);

  const oversizedBody = JSON.stringify({ ingredients: ['a'.repeat(20000)] });
  const bigRes = await fetch(`${baseUrl}/api/recipes/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: oversizedBody,
  });
  assert.equal(bigRes.status, 413);
  const bigJson = await bigRes.json();
  assert.equal(bigJson.error.code, 'PAYLOAD_TOO_LARGE');
});

test('GET /api/recipes/:id returns recipe or 404', async () => {
  const okRes = await fetch(`${baseUrl}/api/recipes/creamy-spinach-pasta?ingredients=pasta,spinach`);
  assert.equal(okRes.status, 200);
  const okData = await okRes.json();
  assert.equal(okData.recipe.id, 'creamy-spinach-pasta');

  const missingRes = await fetch(`${baseUrl}/api/recipes/nonexistent-dish`);
  assert.equal(missingRes.status, 404);
});

test('GET /api/ingredients returns suggestions, vocabulary, aliases, and categories', async () => {
  const res = await fetch(`${baseUrl}/api/ingredients`);
  assert.equal(res.status, 200);
  const data = await res.json();
  assert.ok(Array.isArray(data.suggestions) && data.suggestions.length >= 8);
  assert.ok(Array.isArray(data.vocabulary) && data.vocabulary.includes('tomato'));
  assert.equal(data.aliases.tomatoes, 'tomato');
  assert.equal(data.categories.spinach, 'Produce');
});
