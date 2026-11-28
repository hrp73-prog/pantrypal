'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

function createMockStorage(initial = {}, options = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem(key) {
      if (options.throwOnGet) throw new Error('SecurityError');
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, value) {
      if (options.throwOnProbe && key === '__pantrypal_storage_probe__') {
        throw new Error('Blocked');
      }
      if (options.throwOnWrite && key !== '__pantrypal_storage_probe__') {
        const err = new Error('Quota exceeded');
        err.name = 'QuotaExceededError';
        throw err;
      }
      store.set(key, String(value));
    },
    removeItem(key) {
      store.delete(key);
    },
    dump() {
      return Object.fromEntries(store.entries());
    },
  };
}

test('storage module handles round-trip save and load, corruption recovery, quota errors, and unavailable storage', async () => {
  const {
    STORAGE_KEY,
    isStorageAvailable,
    loadAppState,
    saveAppState,
  } = await import('../public/js/storage.js');

  // 1. Fresh empty storage
  const emptyMock = createMockStorage();
  assert.equal(isStorageAvailable(emptyMock), true);
  const initialLoad = loadAppState(emptyMock);
  assert.equal(initialLoad.ok, true);
  assert.equal(initialLoad.recovered, false);
  assert.deepEqual(initialLoad.state.pantry, []);

  // 2. Round-trip save & load with deduplication & sanitization
  const saved = saveAppState(
    {
      pantry: ['Pasta', 'pasta', 'Tomatoes', ''],
      grocery: [
        {
          id: 'basil-1',
          canonicalName: 'basil',
          label: 'Fresh basil',
          category: 'Produce',
          purchased: true,
          sources: ['Tomato Basil Penne'],
        },
        {
          id: 'bad-row',
          label: '   ',
        },
      ],
      favoriteIds: ['creamy-spinach-pasta', 'creamy-spinach-pasta', ''],
      filters: {
        sortBy: 'quickest',
        vegetarianOnly: true,
        veganOnly: false,
        exactOnly: true,
      },
      checkedSteps: {
        'creamy-spinach-pasta': [2, 0, 2, -1],
      },
    },
    emptyMock
  );
  assert.equal(saved.ok, true);

  const reloaded = loadAppState(emptyMock);
  assert.equal(reloaded.ok, true);
  assert.deepEqual(reloaded.state.pantry, ['Pasta', 'Tomatoes']);
  assert.equal(reloaded.state.grocery.length, 1);
  assert.equal(reloaded.state.grocery[0].purchased, true);
  assert.deepEqual(reloaded.state.favoriteIds, ['creamy-spinach-pasta']);
  assert.equal(reloaded.state.filters.sortBy, 'quickest');
  assert.equal(reloaded.state.filters.vegetarianOnly, true);
  assert.equal(reloaded.state.filters.exactOnly, true);
  assert.deepEqual(reloaded.state.checkedSteps['creamy-spinach-pasta'], [0, 2]);

  // 3. Corrupted JSON recovery
  const corruptMock = createMockStorage({ [STORAGE_KEY]: '{not valid json' });
  const recovered = loadAppState(corruptMock);
  assert.equal(recovered.ok, false);
  assert.equal(recovered.recovered, true);
  assert.ok(recovered.warning.includes('corrupted'));
  assert.deepEqual(recovered.state.pantry, []);
  assert.equal(corruptMock.getItem(STORAGE_KEY), null);

  // 4. Non-object JSON recovery
  const arrayMock = createMockStorage({ [STORAGE_KEY]: '["bad","shape"]' });
  const recoveredArray = loadAppState(arrayMock);
  assert.equal(recoveredArray.recovered, true);
  assert.deepEqual(recoveredArray.state.grocery, []);

  // 5. QuotaExceededError handling
  const quotaMock = createMockStorage({}, { throwOnWrite: true });
  const quotaSave = saveAppState({ pantry: ['Eggs'] }, quotaMock);
  assert.equal(quotaSave.ok, false);
  assert.equal(quotaSave.errorCode, 'QuotaExceededError');

  // 6. Unavailable storage fallback
  const blockedMock = createMockStorage({}, { throwOnProbe: true });
  assert.equal(isStorageAvailable(blockedMock), false);
  const blockedLoad = loadAppState(blockedMock);
  assert.equal(blockedLoad.available, false);
  assert.ok(blockedLoad.warning.includes('unavailable'));
});
