'use strict';

export const STORAGE_KEY = 'pantrypal:v1';
export const STORAGE_VERSION = 1;

const MAX_PANTRY_ITEMS = 50;
const MAX_GROCERY_ITEMS = 200;
const MAX_FAVORITE_IDS = 150;
const MAX_TEXT_LENGTH = 60;
const MAX_SERVINGS_OVERRIDE = 16;

const VALID_SORT_MODES = new Set(['best-match', 'quickest', 'fewest-missing']);
const VALID_THEMES = new Set(['light', 'dark']);
const VALID_CATEGORIES = new Set([
  'Produce',
  'Dairy and eggs',
  'Grains and bakery',
  'Proteins',
  'Pantry',
  'Other',
]);
const VALID_ALLERGENS = new Set([
  'dairy',
  'eggs',
  'gluten',
  'peanuts',
  'tree-nuts',
  'soy',
  'fish',
  'shellfish',
  'sesame',
]);

/**
 * Return a fresh default persisted state object.
 * @returns {object}
 */
export function getDefaultStoredState() {
  return {
    version: STORAGE_VERSION,
    theme: null,
    pantry: [],
    mustInclude: [],
    mustExclude: [],
    excludeAllergens: [],
    targetServings: null,
    grocery: [],
    favoriteIds: [],
    filters: {
      sortBy: 'best-match',
      vegetarianOnly: false,
      veganOnly: false,
      exactOnly: false,
      allergenFreeOnly: false,
    },
    checkedSteps: {},
  };
}

function cleanString(raw, maxLen = MAX_TEXT_LENGTH) {
  if (typeof raw !== 'string') return '';
  const collapsed = raw.trim().replace(/\s+/g, ' ');
  if (!collapsed || collapsed.length > maxLen) return '';
  return collapsed;
}

function sanitizeUniqueList(rawList, maxItems = MAX_PANTRY_ITEMS) {
  const seen = new Set();
  const out = [];
  if (!Array.isArray(rawList)) return out;
  for (const item of rawList) {
    const cleaned = cleanString(item, MAX_TEXT_LENGTH);
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
    if (out.length >= maxItems) break;
  }
  return out;
}

function getBrowserStorage(storageOverride) {
  if (storageOverride !== undefined) return storageOverride;
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage;
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Probe whether web localStorage can be read and written cleanly.
 * @param {Storage | null} [storageOverride]
 * @returns {boolean}
 */
export function isStorageAvailable(storageOverride) {
  const storage = getBrowserStorage(storageOverride);
  if (!storage || typeof storage.getItem !== 'function' || typeof storage.setItem !== 'function') {
    return false;
  }

  const probeKey = '__pantrypal_storage_probe__';
  try {
    storage.setItem(probeKey, '1');
    if (typeof storage.removeItem === 'function') {
      storage.removeItem(probeKey);
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Validate and sanitize raw parsed storage data into a safe state object.
 * @param {unknown} raw
 * @returns {object}
 */
export function sanitizeStoredState(raw) {
  const defaults = getDefaultStoredState();
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    return defaults;
  }

  const rawTheme = cleanString(raw.theme, 16).toLowerCase();
  const theme = VALID_THEMES.has(rawTheme) ? rawTheme : null;

  const pantry = sanitizeUniqueList(raw.pantry, MAX_PANTRY_ITEMS);
  const mustInclude = sanitizeUniqueList(raw.mustInclude, MAX_PANTRY_ITEMS);
  const mustExclude = sanitizeUniqueList(raw.mustExclude, MAX_PANTRY_ITEMS);

  const excludeAllergens = [];
  if (Array.isArray(raw.excludeAllergens)) {
    const seenAllergen = new Set();
    for (const item of raw.excludeAllergens) {
      const lowered = cleanString(item, 30).toLowerCase();
      if (!lowered || !VALID_ALLERGENS.has(lowered) || seenAllergen.has(lowered)) continue;
      seenAllergen.add(lowered);
      excludeAllergens.push(lowered);
    }
  }

  const targetServings =
    Number.isInteger(raw.targetServings) &&
    raw.targetServings >= 1 &&
    raw.targetServings <= MAX_SERVINGS_OVERRIDE
      ? raw.targetServings
      : null;

  // Grocery items: sanitized checklist entries deduplicated by canonicalName
  const grocerySeen = new Set();
  const grocery = [];
  if (Array.isArray(raw.grocery)) {
    for (const entry of raw.grocery) {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) continue;
      const label = cleanString(entry.label, 80);
      const canonicalName = cleanString(
        typeof entry.canonicalName === 'string' ? entry.canonicalName.toLowerCase() : label.toLowerCase(),
        MAX_TEXT_LENGTH
      );
      if (!label || !canonicalName || grocerySeen.has(canonicalName)) continue;
      grocerySeen.add(canonicalName);

      const category = VALID_CATEGORIES.has(entry.category) ? entry.category : 'Other';
      const id = cleanString(entry.id, 100) || `${canonicalName}-${grocery.length}`;
      const sources = Array.isArray(entry.sources)
        ? entry.sources
            .map((s) => cleanString(s, 80))
            .filter(Boolean)
            .slice(0, 20)
        : [];

      grocery.push({
        id,
        canonicalName,
        label,
        category,
        purchased: Boolean(entry.purchased),
        sources,
      });
      if (grocery.length >= MAX_GROCERY_ITEMS) break;
    }
  }

  // Favorite recipe IDs
  const favSeen = new Set();
  const favoriteIds = [];
  if (Array.isArray(raw.favoriteIds)) {
    for (const id of raw.favoriteIds) {
      const cleaned = cleanString(id, 80);
      if (!cleaned || favSeen.has(cleaned)) continue;
      favSeen.add(cleaned);
      favoriteIds.push(cleaned);
      if (favoriteIds.length >= MAX_FAVORITE_IDS) break;
    }
  }

  // Persisted filter preferences
  const rawFilters = raw.filters && typeof raw.filters === 'object' ? raw.filters : {};
  const filters = {
    sortBy: VALID_SORT_MODES.has(rawFilters.sortBy) ? rawFilters.sortBy : 'best-match',
    vegetarianOnly: Boolean(rawFilters.vegetarianOnly),
    veganOnly: Boolean(rawFilters.veganOnly),
    exactOnly: Boolean(rawFilters.exactOnly),
    allergenFreeOnly: Boolean(rawFilters.allergenFreeOnly),
  };

  // Optional checked recipe cooking steps map
  const checkedSteps = {};
  if (raw.checkedSteps && typeof raw.checkedSteps === 'object' && !Array.isArray(raw.checkedSteps)) {
    const keys = Object.keys(raw.checkedSteps).slice(0, MAX_FAVORITE_IDS);
    for (const recipeId of keys) {
      const cleanId = cleanString(recipeId, 80);
      const indices = raw.checkedSteps[recipeId];
      if (!cleanId || !Array.isArray(indices)) continue;
      const validIndices = Array.from(
        new Set(indices.filter((n) => Number.isInteger(n) && n >= 0 && n < 50))
      ).sort((a, b) => a - b);
      if (validIndices.length > 0) {
        checkedSteps[cleanId] = validIndices;
      }
    }
  }

  return {
    version: STORAGE_VERSION,
    theme,
    pantry,
    mustInclude,
    mustExclude,
    excludeAllergens,
    targetServings,
    grocery,
    favoriteIds,
    filters,
    checkedSteps,
  };
}

/**
 * Safely load application state from localStorage with corruption and unavailability recovery.
 * @param {Storage | null} [storageOverride]
 * @returns {{ ok: boolean, available: boolean, recovered: boolean, state: object, warning: string }}
 */
export function loadAppState(storageOverride) {
  const fallback = getDefaultStoredState();
  const storage = getBrowserStorage(storageOverride);

  if (!isStorageAvailable(storage)) {
    return {
      ok: false,
      available: false,
      recovered: false,
      state: fallback,
      warning:
        'Browser storage is unavailable in this window. Pantry items, grocery lists, and favorites will only last for this session.',
    };
  }

  let rawText = null;
  try {
    rawText = storage.getItem(STORAGE_KEY);
  } catch {
    return {
      ok: false,
      available: false,
      recovered: false,
      state: fallback,
      warning: 'Could not read saved browser storage. Using a temporary in-session state.',
    };
  }

  if (!rawText) {
    return {
      ok: true,
      available: true,
      recovered: false,
      state: fallback,
      warning: '',
    };
  }

  let parsed = null;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanup errors when storage cannot remove corrupt entry.
    }
    return {
      ok: false,
      available: true,
      recovered: true,
      state: fallback,
      warning: 'Saved PantryPal browser data was corrupted and safely reset.',
    };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    try {
      storage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore cleanup error.
    }
    return {
      ok: false,
      available: true,
      recovered: true,
      state: fallback,
      warning: 'Saved PantryPal browser data had an unexpected format and was safely reset.',
    };
  }

  return {
    ok: true,
    available: true,
    recovered: false,
    state: sanitizeStoredState(parsed),
    warning: '',
  };
}

/**
 * Save sanitized PantryPal state to localStorage cleanly.
 * @param {object} nextState
 * @param {Storage | null} [storageOverride]
 * @returns {{ ok: boolean, available: boolean, errorCode?: string }}
 */
export function saveAppState(nextState, storageOverride) {
  const storage = getBrowserStorage(storageOverride);
  if (!isStorageAvailable(storage)) {
    return { ok: false, available: false };
  }

  const sanitized = sanitizeStoredState(nextState);
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(sanitized));
    return { ok: true, available: true };
  } catch (err) {
    return {
      ok: false,
      available: true,
      errorCode: err?.name || 'STORAGE_WRITE_ERROR',
    };
  }
}
