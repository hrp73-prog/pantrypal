'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { validateMatchRequest } = require('../lib/validation');

test('accepts a valid ingredients array', () => {
  const result = validateMatchRequest({ ingredients: ['pasta', 'tomatoes', 'garlic'] });
  assert.equal(result.ok, true);
  assert.deepEqual(result.ingredients, ['pasta', 'tomatoes', 'garlic']);
});

test('rejects missing body, arrays, and missing ingredients property', () => {
  assert.equal(validateMatchRequest(null).ok, false);
  assert.equal(validateMatchRequest(['pasta']).ok, false);
  const missing = validateMatchRequest({ items: ['pasta'] });
  assert.equal(missing.ok, false);
  assert.equal(missing.code, 'MISSING_INGREDIENTS');
});

test('rejects empty ingredient arrays and non-array ingredients', () => {
  const empty = validateMatchRequest({ ingredients: [] });
  assert.equal(empty.ok, false);
  assert.equal(empty.code, 'EMPTY_INGREDIENTS');

  const wrongType = validateMatchRequest({ ingredients: 'pasta' });
  assert.equal(wrongType.ok, false);
  assert.equal(wrongType.code, 'INVALID_INGREDIENTS_TYPE');
});

test('rejects blank strings, non-strings, nested objects, and control chars', () => {
  assert.equal(validateMatchRequest({ ingredients: ['   '] }).code, 'BLANK_INGREDIENT');
  assert.equal(validateMatchRequest({ ingredients: [null] }).code, 'INVALID_INGREDIENT_ITEM');
  assert.equal(validateMatchRequest({ ingredients: [{ name: 'egg' }] }).code, 'INVALID_INGREDIENT_ITEM');
  assert.equal(validateMatchRequest({ ingredients: ['egg\n'] }).code, 'INVALID_INGREDIENT_CHARACTERS');
});

test('enforces max 50 ingredients and max 60 characters per ingredient', () => {
  const fiftyOne = Array.from({ length: 51 }, (_, i) => `item-${i}`);
  assert.equal(validateMatchRequest({ ingredients: fiftyOne }).code, 'TOO_MANY_INGREDIENTS');

  const tooLong = 'a'.repeat(61);
  assert.equal(validateMatchRequest({ ingredients: [tooLong] }).code, 'INGREDIENT_TOO_LONG');
});
