'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

async function loadServingsModule() {
  const fileUrl = pathToFileURL(path.join(__dirname, '..', 'public', 'js', 'servings.js')).href;
  return import(fileUrl);
}

test('parseQuantityNumber parses integers, decimals, simple fractions, and mixed fractions', async () => {
  const { parseQuantityNumber } = await loadServingsModule();

  assert.equal(parseQuantityNumber('200'), 200);
  assert.equal(parseQuantityNumber('1.5'), 1.5);
  assert.equal(parseQuantityNumber('1/2'), 0.5);
  assert.equal(parseQuantityNumber('3/4'), 0.75);
  assert.equal(parseQuantityNumber('1 1/2'), 1.5);
  assert.equal(parseQuantityNumber('to taste'), null);
  assert.equal(parseQuantityNumber('0'), null);
});

test('scaleQuantityText doubles, halves, and keeps kitchen fractions readable', async () => {
  const { scaleQuantityText } = await loadServingsModule();

  assert.equal(scaleQuantityText('200', 2, 4), '400');
  assert.equal(scaleQuantityText('1/2', 2, 4), '1');
  assert.equal(scaleQuantityText('1/2', 2, 1), '1/4');
  assert.equal(scaleQuantityText('1 1/2', 2, 4), '3');
  assert.equal(scaleQuantityText('2-3', 2, 4), '4-6');
  assert.equal(scaleQuantityText('to taste', 2, 6), 'to taste');
  assert.equal(scaleQuantityText('1', 4, 2), '1/2');
});
