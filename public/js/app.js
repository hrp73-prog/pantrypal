'use strict';

import {
  ApiError,
  browseRecipesOnServer,
  fetchIngredientsCatalog,
  fetchRecipeById,
  matchRecipesOnServer,
} from './api.js';
import {
  scaleQuantityText,
} from './servings.js';
import {
  loadAppState,
  saveAppState,
} from './storage.js';
import {
  buildRecipeCard,
  createAlertIcon,
  createCheckIcon,
  createMatchRing,
  createPlusIcon,
  createRecipePhotoFrame,
  createTrashIcon,
  formatMatchStatusText,
  renderLoadingSkeletons,
} from './ui.js';

const CATEGORY_ORDER = [
  'Produce',
  'Dairy and eggs',
  'Grains and bakery',
  'Proteins',
  'Pantry',
  'Other',
];

const TOP_9_ALLERGENS = [
  'dairy',
  'eggs',
  'gluten',
  'peanuts',
  'tree-nuts',
  'soy',
  'fish',
  'shellfish',
  'sesame',
];

const RULE_GROUP_TERMS = [
  'dairy',
  'gluten',
  'nuts',
  'peanuts',
  'tree nuts',
  'eggs',
  'soy',
  'fish',
  'shellfish',
  'sesame',
  'meat',
  'poultry',
  'seafood',
];

const EXAMPLE_MIXES = [
  { name: 'Tuscan Pasta Night', items: ['Pasta', 'Tomatoes', 'Garlic', 'Spinach'] },
  { name: 'Paneer & Rice Feast', items: ['Paneer', 'Tomatoes', 'Onion', 'Garlic', 'Ginger', 'Rice'] },
  { name: 'Street Taco Fiesta', items: ['Chicken', 'Black beans', 'Avocado', 'Lime', 'Onion', 'Cilantro'] },
  { name: 'Mediterranean Chickpea Bowl', items: ['Chickpeas', 'Cucumber', 'Tomatoes', 'Lemon', 'Olive oil', 'Feta'] },
  { name: 'Savory Breakfast Skillet', items: ['Eggs', 'Potatoes', 'Spinach', 'Cheese', 'Onion'] },
  { name: 'Weeknight Tofu Stir-Fry', items: ['Tofu', 'Broccoli', 'Soy sauce', 'Garlic', 'Ginger', 'Rice'] },
  { name: 'Allergen-Free Harvest Bowl', items: ['Sweet potatoes', 'Black beans', 'Quinoa', 'Kale', 'Avocado', 'Lime'] },
  { name: 'Cozy Lentil & Tomato Stew', items: ['Red lentils', 'Tomatoes', 'Carrots', 'Onion', 'Garlic', 'Cumin'] },
];

const STAPLE_GROUPS = [
  { title: 'Produce', items: ['Tomatoes', 'Spinach', 'Onion', 'Garlic', 'Potatoes', 'Bell peppers', 'Lemon', 'Avocado'] },
  { title: 'Dairy & Eggs', items: ['Eggs', 'Cheese', 'Butter', 'Milk', 'Parmesan', 'Yogurt'] },
  { title: 'Grains & Bakery', items: ['Pasta', 'Rice', 'Bread', 'Tortillas', 'Oats', 'Quinoa'] },
  { title: 'Proteins & Pantry', items: ['Chickpeas', 'Black beans', 'Lentils', 'Chicken', 'Tofu', 'Olive oil', 'Soy sauce', 'Cumin'] },
];

const state = {
  activeView: 'discover',
  themePreference: null,
  pantry: [],
  mustInclude: [],
  mustExclude: [],
  excludeAllergens: [],
  targetServings: null,
  recipeQuery: '',
  resultsMode: 'idle',
  lastExampleIndex: -1,
  recipes: [],
  favoriteIds: [],
  favoritesCache: new Map(),
  grocery: [],
  suggestions: ['Eggs', 'Rice', 'Pasta', 'Tomatoes', 'Spinach', 'Onion', 'Garlic', 'Potatoes', 'Cheese', 'Chicken', 'Chickpeas', 'Bell peppers'],
  vocabulary: [],
  aliases: {},
  categories: {},
  allergensMap: {},
  recipeSummaries: [],
  filters: {
    search: '',
    mealType: 'all',
    cuisine: 'all',
    maxTime: 'all',
    vegetarianOnly: false,
    veganOnly: false,
    exactOnly: false,
    allergenFreeOnly: false,
    sortBy: 'best-match',
  },
  hasSearched: false,
  isLoading: false,
  activeAbortController: null,
  activeRecipeDetail: null,
  modalServingsByRecipe: new Map(),
  checkedStepsByRecipe: new Map(),
  modalOpenerEl: null,
  confirmAction: null,
};

const els = {
  views: {
    discover: document.getElementById('view-discover'),
    pantry: document.getElementById('view-pantry'),
    grocery: document.getElementById('view-grocery'),
    favorites: document.getElementById('view-favorites'),
  },
  navButtons: document.querySelectorAll('[data-view-target]'),
  themeMeta: document.getElementById('meta-theme-color'),
  themeToggleBtn: document.getElementById('theme-toggle-btn'),
  themeToggleLabel: document.getElementById('theme-toggle-label'),
  navCounts: {
    pantry: document.getElementById('nav-count-pantry'),
    grocery: document.getElementById('nav-count-grocery'),
    favorites: document.getElementById('nav-count-favorites'),
    mobilePantry: document.getElementById('mobile-count-pantry'),
    mobileGrocery: document.getElementById('mobile-count-grocery'),
    mobileFavorites: document.getElementById('mobile-count-favorites'),
  },
  catalogCountLabel: document.getElementById('catalog-count-label'),
  heroMedia: document.getElementById('hero-media'),
  heroImgPrimary: document.getElementById('hero-img-primary'),
  heroImgSecondary: document.getElementById('hero-img-secondary'),
  heroDishPill: document.getElementById('hero-dish-pill'),
  storageWarning: document.getElementById('storage-warning'),
  recipeLookupForm: document.getElementById('recipe-lookup-form'),
  recipeSearchInput: document.getElementById('recipe-search-input'),
  recipeListbox: document.getElementById('recipe-listbox'),
  recipeSearchBtn: document.getElementById('recipe-search-btn'),
  browseAllBtn: document.getElementById('browse-all-btn'),
  clearRecipeSearchBtn: document.getElementById('clear-recipe-search-btn'),
  quickAllergenFreeBtn: document.getElementById('quick-allergen-free-btn'),
  quickDishBtns: document.querySelectorAll('.quick-dish-btn'),
  pantryForm: document.getElementById('pantry-form'),
  input: document.getElementById('ingredient-input'),
  listbox: document.getElementById('ingredient-listbox'),
  addBtn: document.getElementById('add-ingredient-btn'),
  findBtn: document.getElementById('find-recipes-btn'),
  exampleBtn: document.getElementById('try-example-btn'),
  clearPantryBtn: document.getElementById('clear-pantry-btn'),
  chips: document.getElementById('pantry-chips'),
  suggestions: document.getElementById('ingredient-suggestions'),
  mustIncludeInput: document.getElementById('must-include-input'),
  mustIncludeListbox: document.getElementById('must-include-listbox'),
  addIncludeBtn: document.getElementById('add-include-btn'),
  mustIncludeChips: document.getElementById('must-include-chips'),
  mustExcludeInput: document.getElementById('must-exclude-input'),
  mustExcludeListbox: document.getElementById('must-exclude-listbox'),
  addExcludeBtn: document.getElementById('add-exclude-btn'),
  mustExcludeChips: document.getElementById('must-exclude-chips'),
  rulesError: document.getElementById('rules-error'),
  errorBox: document.getElementById('match-error'),
  statusBox: document.getElementById('match-status'),
  resultsHeading: document.getElementById('results-heading'),
  targetServingsSelect: document.getElementById('target-servings-select'),
  filterToolbar: document.getElementById('filter-toolbar'),
  filterSearch: document.getElementById('filter-search-input'),
  filterMeal: document.getElementById('filter-meal'),
  filterCuisine: document.getElementById('filter-cuisine'),
  filterTime: document.getElementById('filter-time'),
  sortRecipes: document.getElementById('sort-recipes'),
  toggleVeg: document.getElementById('toggle-vegetarian'),
  toggleVegan: document.getElementById('toggle-vegan'),
  toggleExact: document.getElementById('toggle-exact'),
  toggleAllergenFree: document.getElementById('toggle-allergen-free'),
  allergenFilterPills: document.querySelectorAll('[data-allergen]'),
  filterActiveMeta: document.getElementById('filter-active-meta'),
  filterActiveCount: document.getElementById('filter-active-count'),
  resetFiltersBtn: document.getElementById('reset-filters-btn'),
  results: document.getElementById('recipe-results'),
  railSummary: document.getElementById('rail-grocery-summary'),
  railProgressFill: document.getElementById('rail-progress-fill'),
  railForm: document.getElementById('rail-grocery-form'),
  railInput: document.getElementById('rail-grocery-input'),
  railError: document.getElementById('rail-grocery-error'),
  railItems: document.getElementById('rail-grocery-items'),
  pantryViewForm: document.getElementById('pantry-view-form'),
  pantryViewInput: document.getElementById('pantry-view-input'),
  pantryViewError: document.getElementById('pantry-view-error'),
  pantryViewList: document.getElementById('pantry-view-list'),
  pantryViewCount: document.getElementById('pantry-view-count'),
  pantryViewClearBtn: document.getElementById('pantry-view-clear-btn'),
  pantryFindBtn: document.getElementById('pantry-find-btn'),
  pantryStapleGroups: document.getElementById('pantry-staple-groups'),
  groceryProgressText: document.getElementById('grocery-progress-text'),
  groceryProgressFill: document.getElementById('grocery-progress-fill'),
  groceryAddForm: document.getElementById('grocery-add-form'),
  groceryAddInput: document.getElementById('grocery-add-input'),
  groceryAddError: document.getElementById('grocery-add-error'),
  groceryContainer: document.getElementById('grocery-categories-container'),
  clearPurchasedBtn: document.getElementById('clear-purchased-btn'),
  clearGroceryBtn: document.getElementById('clear-grocery-btn'),
  favoritesGrid: document.getElementById('favorites-grid'),
  favoritesSubtitle: document.getElementById('favorites-subtitle'),
  recipeModalBackdrop: document.getElementById('recipe-modal-backdrop'),
  recipeDialog: document.getElementById('recipe-dialog'),
  detailKicker: document.getElementById('detail-kicker'),
  detailBody: document.getElementById('detail-body'),
  detailCloseBtn: document.getElementById('detail-close-btn'),
  confirmModalBackdrop: document.getElementById('confirm-modal-backdrop'),
  confirmDialog: document.getElementById('confirm-dialog'),
  confirmTitle: document.getElementById('confirm-title'),
  confirmMessage: document.getElementById('confirm-message'),
  confirmCancelBtn: document.getElementById('confirm-cancel-btn'),
  confirmAcceptBtn: document.getElementById('confirm-accept-btn'),
  toastRegion: document.getElementById('toast-region'),
};

function cleanText(raw) {
  return String(raw || '').trim().replace(/\s+/g, ' ');
}

function normalizeIngredientName(raw) {
  const lowered = cleanText(raw).toLowerCase();
  if (!lowered) return '';
  return state.aliases[lowered] || lowered;
}

function categorizeIngredientName(raw) {
  const canonical = normalizeIngredientName(raw);
  return state.categories[canonical] || 'Other';
}

let activeToastTimer = null;

function showToast(message) {
  if (activeToastTimer) {
    clearTimeout(activeToastTimer);
    activeToastTimer = null;
  }
  els.toastRegion.textContent = '';

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  els.toastRegion.appendChild(toast);

  activeToastTimer = setTimeout(() => {
    toast.remove();
    activeToastTimer = null;
  }, 3000);
}

function clearMatchError() {
  els.errorBox.hidden = true;
  els.errorBox.textContent = '';
}

function showMatchError(message, status) {
  els.errorBox.hidden = false;
  els.errorBox.textContent = '';
  els.errorBox.appendChild(createAlertIcon(18));
  const span = document.createElement('span');
  span.textContent = status ? `Server error (${status}): ${message}` : message;
  els.errorBox.appendChild(span);
}

function setInlineError(el, message) {
  if (!message) {
    el.hidden = true;
    el.textContent = '';
    return;
  }
  el.hidden = false;
  el.textContent = message;
}

function showStorageWarning(message) {
  if (!els.storageWarning || !message) return;
  els.storageWarning.hidden = false;
  els.storageWarning.textContent = '';

  const textSpan = document.createElement('span');
  textSpan.textContent = message;

  const dismissBtn = document.createElement('button');
  dismissBtn.type = 'button';
  dismissBtn.className = 'storage-banner-dismiss';
  dismissBtn.setAttribute('aria-label', 'Dismiss storage notice');
  dismissBtn.textContent = '×';
  dismissBtn.addEventListener('click', () => {
    els.storageWarning.hidden = true;
  });

  els.storageWarning.append(textSpan, dismissBtn);
}

function getEffectiveExcludedAllergens() {
  if (state.filters.allergenFreeOnly) {
    return [...TOP_9_ALLERGENS];
  }
  return [...state.excludeAllergens];
}

function getEffectiveServingsForRecipe(recipe) {
  if (!recipe) return 2;
  const modalOverride = state.modalServingsByRecipe.get(recipe.id);
  if (Number.isInteger(modalOverride) && modalOverride >= 1) {
    return modalOverride;
  }
  if (Number.isInteger(state.targetServings) && state.targetServings >= 1) {
    return state.targetServings;
  }
  return recipe.servings || 2;
}

function syncAllergenFilterButtons() {
  if (els.toggleAllergenFree) {
    els.toggleAllergenFree.setAttribute('aria-pressed', String(state.filters.allergenFreeOnly));
  }
  if (els.allergenFilterPills) {
    els.allergenFilterPills.forEach((btn) => {
      const tokens = String(btn.dataset.allergen || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      const isPressed =
        tokens.length > 0 && tokens.every((tok) => state.excludeAllergens.includes(tok));
      btn.setAttribute('aria-pressed', String(isPressed));
    });
  }
}

function getSystemPreferredTheme() {
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function getEffectiveTheme() {
  if (state.themePreference === 'dark' || state.themePreference === 'light') {
    return state.themePreference;
  }
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : getSystemPreferredTheme();
}

function applyTheme(theme, persist = false) {
  const normalized = theme === 'dark' ? 'dark' : 'light';
  const isDark = normalized === 'dark';
  document.documentElement.dataset.theme = normalized;

  if (els.themeMeta) {
    els.themeMeta.setAttribute('content', isDark ? '#111613' : '#214C3B');
  }

  if (els.themeToggleBtn) {
    const nextActionLabel = isDark ? 'Switch to light mode' : 'Switch to dark mode';
    els.themeToggleBtn.setAttribute('aria-pressed', String(isDark));
    els.themeToggleBtn.setAttribute('aria-label', nextActionLabel);
    els.themeToggleBtn.setAttribute('title', nextActionLabel);
  }

  if (els.themeToggleLabel) {
    els.themeToggleLabel.textContent = isDark ? 'Light' : 'Dark';
  }

  if (persist) {
    persistState();
  }
}

function persistState() {
  const checkedSteps = {};
  state.checkedStepsByRecipe.forEach((stepSet, recipeId) => {
    if (stepSet && stepSet.size > 0) {
      checkedSteps[recipeId] = Array.from(stepSet).sort((a, b) => a - b);
    }
  });

  const res = saveAppState({
    theme: state.themePreference,
    pantry: state.pantry,
    mustInclude: state.mustInclude,
    mustExclude: state.mustExclude,
    excludeAllergens: state.excludeAllergens,
    targetServings: state.targetServings,
    grocery: state.grocery,
    favoriteIds: state.favoriteIds,
    filters: {
      sortBy: state.filters.sortBy,
      vegetarianOnly: state.filters.vegetarianOnly,
      veganOnly: state.filters.veganOnly,
      exactOnly: state.filters.exactOnly,
      allergenFreeOnly: state.filters.allergenFreeOnly,
    },
    checkedSteps,
  });

  if (!res.ok && res.available && res.errorCode === 'QuotaExceededError') {
    showStorageWarning('Browser storage limit reached; recent changes could not be saved.');
  }
}

function hydrateStateFromStorage() {
  const loaded = loadAppState();
  if (loaded.warning) {
    showStorageWarning(loaded.warning);
  }
  const saved = loaded.state;
  state.themePreference =
    saved.theme === 'dark' || saved.theme === 'light' ? saved.theme : null;
  applyTheme(state.themePreference || getSystemPreferredTheme(), false);
  state.pantry = Array.isArray(saved.pantry) ? saved.pantry : [];
  state.mustInclude = Array.isArray(saved.mustInclude) ? saved.mustInclude : [];
  state.mustExclude = Array.isArray(saved.mustExclude) ? saved.mustExclude : [];
  state.excludeAllergens = Array.isArray(saved.excludeAllergens) ? saved.excludeAllergens : [];
  state.targetServings =
    Number.isInteger(saved.targetServings) && saved.targetServings >= 1
      ? saved.targetServings
      : null;
  state.grocery = Array.isArray(saved.grocery) ? saved.grocery : [];
  state.favoriteIds = Array.isArray(saved.favoriteIds) ? saved.favoriteIds : [];

  if (saved.filters) {
    state.filters.sortBy = saved.filters.sortBy || 'best-match';
    state.filters.vegetarianOnly = Boolean(saved.filters.vegetarianOnly);
    state.filters.veganOnly = Boolean(saved.filters.veganOnly);
    state.filters.exactOnly = Boolean(saved.filters.exactOnly);
    state.filters.allergenFreeOnly = Boolean(saved.filters.allergenFreeOnly);
  }

  state.checkedStepsByRecipe = new Map();
  if (saved.checkedSteps && typeof saved.checkedSteps === 'object') {
    Object.entries(saved.checkedSteps).forEach(([recipeId, stepIndices]) => {
      if (Array.isArray(stepIndices) && stepIndices.length > 0) {
        state.checkedStepsByRecipe.set(recipeId, new Set(stepIndices));
      }
    });
  }

  els.sortRecipes.value = state.filters.sortBy;
  els.targetServingsSelect.value = state.targetServings ? String(state.targetServings) : 'default';
  els.toggleVeg.setAttribute('aria-pressed', String(state.filters.vegetarianOnly));
  els.toggleVegan.setAttribute('aria-pressed', String(state.filters.veganOnly));
  els.toggleExact.setAttribute('aria-pressed', String(state.filters.exactOnly));
  syncAllergenFilterButtons();
}

function updateBadges() {
  const pantryCount = state.pantry.length;
  const remainingGrocery = state.grocery.filter((item) => !item.purchased).length;
  const favCount = state.favoriteIds.length;

  els.navCounts.pantry.textContent = String(pantryCount);
  els.navCounts.grocery.textContent = String(remainingGrocery);
  els.navCounts.favorites.textContent = String(favCount);

  const mobilePairs = [
    [els.navCounts.mobilePantry, pantryCount],
    [els.navCounts.mobileGrocery, remainingGrocery],
    [els.navCounts.mobileFavorites, favCount],
  ];
  for (const [badge, count] of mobilePairs) {
    badge.textContent = String(count);
    badge.hidden = count === 0;
  }

  els.clearPantryBtn.disabled = pantryCount === 0;
  els.pantryViewClearBtn.disabled = pantryCount === 0;
}

/* ==================== HERO PHOTO CAROUSEL ==================== */

function shuffleSlides(items) {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const heroCarousel = {
  slides: [],
  cursor: 0,
  activeSlot: 0,
  timerId: null,
  isPaused: false,
  isAdvancing: false,
};

function updateHeroDishPill(slide) {
  if (!els.heroDishPill || !slide || !slide.name) return;
  els.heroDishPill.textContent = slide.name;
  els.heroDishPill.dataset.recipeQuery = slide.name;
  els.heroDishPill.setAttribute('aria-label', `View featured recipe: ${slide.name}`);
  els.heroDishPill.hidden = false;
}

function advanceHeroSlide() {
  if (
    heroCarousel.isAdvancing ||
    heroCarousel.isPaused ||
    heroCarousel.slides.length < 2 ||
    document.hidden ||
    !els.heroMedia ||
    els.heroMedia.offsetParent === null
  ) {
    return;
  }

  heroCarousel.isAdvancing = true;
  heroCarousel.cursor += 1;

  if (heroCarousel.cursor >= heroCarousel.slides.length) {
    const lastShownUrl = heroCarousel.slides[heroCarousel.slides.length - 1]?.imageUrl;
    const reshuffled = shuffleSlides(heroCarousel.slides);
    if (reshuffled.length > 1 && reshuffled[0].imageUrl === lastShownUrl) {
      [reshuffled[0], reshuffled[1]] = [reshuffled[1], reshuffled[0]];
    }
    heroCarousel.slides = reshuffled;
    heroCarousel.cursor = 0;
  }

  const nextSlide = heroCarousel.slides[heroCarousel.cursor];
  if (!nextSlide || !nextSlide.imageUrl) {
    heroCarousel.isAdvancing = false;
    return;
  }

  const incomingEl = heroCarousel.activeSlot === 0 ? els.heroImgSecondary : els.heroImgPrimary;
  const outgoingEl = heroCarousel.activeSlot === 0 ? els.heroImgPrimary : els.heroImgSecondary;
  if (!incomingEl || !outgoingEl) {
    heroCarousel.isAdvancing = false;
    return;
  }

  const commitSwap = () => {
    incomingEl.src = nextSlide.imageUrl;
    incomingEl.alt = nextSlide.imageAlt || nextSlide.name;
    incomingEl.setAttribute('aria-hidden', 'false');
    incomingEl.classList.add('is-active');

    outgoingEl.classList.remove('is-active');
    outgoingEl.setAttribute('aria-hidden', 'true');

    heroCarousel.activeSlot = heroCarousel.activeSlot === 0 ? 1 : 0;
    updateHeroDishPill(nextSlide);
    try {
      if (window.sessionStorage) {
        window.sessionStorage.setItem('pantrypal:lastHero', nextSlide.imageUrl);
      }
    } catch {
      // Ignore sessionStorage restrictions.
    }
    heroCarousel.isAdvancing = false;
  };

  let settled = false;
  const finishAdvance = (ok) => {
    if (settled) return;
    settled = true;
    if (ok) {
      commitSwap();
    } else {
      heroCarousel.isAdvancing = false;
    }
  };

  const preloader = new Image();
  preloader.onload = () => finishAdvance(true);
  preloader.onerror = () => finishAdvance(false);
  preloader.src = nextSlide.imageUrl;
  if (preloader.complete && preloader.naturalWidth > 0) {
    finishAdvance(true);
  }
}

function startHeroSlideshow(summaries) {
  if (!els.heroMedia || !els.heroImgPrimary || !els.heroImgSecondary) return;
  const pool = (Array.isArray(summaries) ? summaries : [])
    .filter((s) => s && typeof s.imageUrl === 'string' && s.imageUrl.startsWith('https://'))
    .map((s) => ({
      name: s.name,
      imageUrl: s.imageUrl,
      imageAlt: s.imageAlt || s.name,
    }));

  if (pool.length < 2) return;

  try {
    if (window.sessionStorage) {
      window.sessionStorage.setItem('pantrypal:heroPool', JSON.stringify(pool));
    }
  } catch {
    // Ignore storage quota issues.
  }

  const currentSrc = els.heroImgPrimary.getAttribute('src') || '';
  const currentMatch = pool.find((item) => item.imageUrl === currentSrc);
  const remaining = shuffleSlides(pool.filter((item) => item.imageUrl !== currentSrc));

  heroCarousel.slides = currentMatch ? [currentMatch, ...remaining] : remaining;
  heroCarousel.cursor = 0;
  heroCarousel.activeSlot = 0;

  if (currentMatch) {
    updateHeroDishPill(currentMatch);
  }

  if (heroCarousel.timerId) {
    clearInterval(heroCarousel.timerId);
  }
  heroCarousel.timerId = setInterval(advanceHeroSlide, 4800);
}

/* ==================== VIEW NAVIGATION ==================== */

function setActiveView(viewName, updateHash = true) {
  const validView = els.views[viewName] ? viewName : 'discover';
  state.activeView = validView;

  Object.entries(els.views).forEach(([name, section]) => {
    const active = name === validView;
    section.hidden = !active;
    section.classList.toggle('is-active', active);
  });

  els.navButtons.forEach((btn) => {
    if (!btn.classList.contains('nav-tab') && !btn.classList.contains('mobile-tab')) return;
    const isCurrent = btn.dataset.viewTarget === validView;
    btn.classList.toggle('is-active', isCurrent);
    if (isCurrent) {
      btn.setAttribute('aria-current', 'page');
    } else {
      btn.removeAttribute('aria-current');
    }
  });

  if (updateHash && window.location.hash !== `#${validView}`) {
    window.history.replaceState(null, '', `#${validView}`);
  }

  if (validView === 'favorites') {
    refreshAndRenderFavorites();
  }
}

/* ==================== PANTRY, RULES & AUTOCOMPLETE ==================== */

const autocompleteControllers = [];

function buildIngredientCandidates(includeRuleGroups = false) {
  const unique = new Set(state.vocabulary);
  Object.keys(state.aliases).forEach((alias) => unique.add(alias));
  if (includeRuleGroups) {
    RULE_GROUP_TERMS.forEach((groupTerm) => unique.add(groupTerm));
  }
  return Array.from(unique).sort((a, b) => a.localeCompare(b));
}

function getRankedIngredientSuggestions(queryText, excludeList = [], includeRuleGroups = false) {
  const parts = String(queryText).split(',');
  const activeFragment = cleanText(parts[parts.length - 1]).toLowerCase();
  if (!activeFragment || activeFragment.length < 1) return [];

  const existingCanonical = new Set(excludeList.map((item) => normalizeIngredientName(item)));
  const candidates = buildIngredientCandidates(includeRuleGroups);
  const startsWith = [];
  const contains = [];

  for (const term of candidates) {
    const canonical = normalizeIngredientName(term);
    if (existingCanonical.has(canonical)) continue;
    if (term.startsWith(activeFragment)) startsWith.push(term);
    else if (term.includes(activeFragment)) contains.push(term);
  }

  const seenTerms = new Set();
  const seenCanonical = new Set();
  const ranked = [];
  for (const term of [...startsWith, ...contains]) {
    if (seenTerms.has(term)) continue;
    const canonical = normalizeIngredientName(term);
    if (seenCanonical.has(canonical)) continue;
    seenTerms.add(term);
    seenCanonical.add(canonical);
    const meta =
      RULE_GROUP_TERMS.includes(term) && canonical === term
        ? 'food group'
        : canonical !== term
          ? `matches ${canonical}`
          : '';
    ranked.push({ label: term, meta, value: term });
    if (ranked.length >= 7) break;
  }
  return ranked;
}

function getRankedRecipeSuggestions(queryText) {
  const query = cleanText(queryText).toLowerCase();
  if (!query || state.recipeSummaries.length === 0) return [];

  const startsWith = [];
  const containsName = [];
  const containsMeta = [];

  for (const summary of state.recipeSummaries) {
    const nameLower = summary.name.toLowerCase();
    const metaLower = `${summary.cuisine} ${summary.mealType}`.toLowerCase();
    if (nameLower.startsWith(query)) startsWith.push(summary);
    else if (nameLower.includes(query)) containsName.push(summary);
    else if (metaLower.includes(query)) containsMeta.push(summary);
  }

  return [...startsWith, ...containsName, ...containsMeta].slice(0, 8).map((summary) => ({
    label: summary.name,
    meta: `${summary.cuisine} · ${summary.mealType} · ${summary.totalTimeMinutes}m`,
    value: summary.name,
    recipeSummary: summary,
  }));
}

function createAutocompleteController({
  inputEl,
  listboxEl,
  optionPrefix,
  getItems,
  onSelect,
  onEnterWithoutSelection,
}) {
  let currentMatches = [];
  let currentIndex = -1;

  const close = () => {
    currentMatches = [];
    currentIndex = -1;
    listboxEl.hidden = true;
    listboxEl.textContent = '';
    inputEl.setAttribute('aria-expanded', 'false');
    inputEl.setAttribute('aria-activedescendant', '');
  };

  const highlight = (nextIndex) => {
    const options = listboxEl.querySelectorAll('[role="option"]');
    options.forEach((opt, idx) => {
      const active = idx === nextIndex;
      opt.classList.toggle('is-highlighted', active);
      opt.setAttribute('aria-selected', String(active));
    });
    currentIndex = nextIndex;
    inputEl.setAttribute(
      'aria-activedescendant',
      nextIndex >= 0 && options[nextIndex] ? options[nextIndex].id : ''
    );
  };

  const update = () => {
    const items = getItems(inputEl.value);
    if (!items || items.length === 0) {
      close();
      return;
    }

    currentMatches = items;
    currentIndex = -1;
    listboxEl.textContent = '';

    items.forEach((item, idx) => {
      const li = document.createElement('li');
      li.role = 'option';
      li.id = `${optionPrefix}-${idx}`;
      li.className = 'autocomplete-option';
      li.setAttribute('aria-selected', 'false');

      const nameSpan = document.createElement('span');
      nameSpan.textContent = item.label;
      li.appendChild(nameSpan);

      if (item.meta) {
        const metaSpan = document.createElement('span');
        metaSpan.className = 'autocomplete-meta';
        metaSpan.textContent = item.meta;
        li.appendChild(metaSpan);
      }

      li.addEventListener('mousedown', (event) => {
        event.preventDefault();
        close();
        onSelect(item);
      });
      listboxEl.appendChild(li);
    });

    listboxEl.hidden = false;
    inputEl.setAttribute('aria-expanded', 'true');
  };

  inputEl.addEventListener('input', update);
  inputEl.addEventListener('keydown', (event) => {
    const hasOpenList = !listboxEl.hidden && currentMatches.length > 0;

    if (event.key === 'ArrowDown' && hasOpenList) {
      event.preventDefault();
      highlight((currentIndex + 1) % currentMatches.length);
      return;
    }

    if (event.key === 'ArrowUp' && hasOpenList) {
      event.preventDefault();
      highlight(currentIndex <= 0 ? currentMatches.length - 1 : currentIndex - 1);
      return;
    }

    if (event.key === 'Escape' && hasOpenList) {
      event.preventDefault();
      close();
      return;
    }

    if (event.key === 'Enter') {
      if (hasOpenList && currentIndex >= 0) {
        event.preventDefault();
        const chosen = currentMatches[currentIndex];
        close();
        onSelect(chosen);
        return;
      }
      if (typeof onEnterWithoutSelection === 'function') {
        onEnterWithoutSelection(event);
      }
    }
  });

  const controller = { inputEl, close };
  autocompleteControllers.push(controller);
  return controller;
}

function closeAllAutocompletes() {
  autocompleteControllers.forEach((ctrl) => ctrl.close());
}

function selectIngredientIntoPantry(term) {
  const current = els.input.value;
  const segments = current.split(',');
  segments[segments.length - 1] = ` ${term}`;
  const combined = segments.map((s) => cleanText(s)).filter(Boolean).join(', ');
  addIngredientsFromText(combined, els.errorBox, true);
  els.input.value = '';
  closeAllAutocompletes();
  els.input.focus();
}

function addIngredientsFromText(rawText, errorTarget = null, isMatchBanner = false) {
  const parts = String(rawText)
    .split(',')
    .map((p) => cleanText(p))
    .filter(Boolean);

  if (parts.length === 0) {
    if (isMatchBanner) {
      showMatchError('Enter at least one ingredient name before adding to your pantry.');
    } else if (errorTarget) {
      setInlineError(errorTarget, 'Enter at least one ingredient name.');
    }
    return false;
  }

  for (const part of parts) {
    if (part.length > 60) {
      const msg = 'Each ingredient name must be 60 characters or fewer.';
      if (isMatchBanner) showMatchError(msg);
      else if (errorTarget) setInlineError(errorTarget, msg);
      return false;
    }
  }

  clearMatchError();
  if (errorTarget && !isMatchBanner) setInlineError(errorTarget, '');

  const existingCanonical = new Set(state.pantry.map((item) => normalizeIngredientName(item)));
  let addedCount = 0;

  for (const part of parts) {
    const canonical = normalizeIngredientName(part);
    if (!canonical || existingCanonical.has(canonical)) continue;
    if (state.pantry.length >= 50) {
      const limitMsg = 'Pantry supports up to 50 ingredients at once.';
      if (isMatchBanner) showMatchError(limitMsg);
      else if (errorTarget) setInlineError(errorTarget, limitMsg);
      break;
    }
    existingCanonical.add(canonical);
    state.pantry.push(part);
    addedCount += 1;
  }

  if (addedCount > 0) {
    persistState();
  }
  renderPantryEverywhere();
  return addedCount > 0 || parts.length > 0;
}

function removePantryIndex(index) {
  const removed = state.pantry.splice(index, 1)[0];
  if (removed) {
    persistState();
  }
  renderPantryEverywhere();
  if (removed) {
    showToast(`Removed ${removed} from pantry.`);
  }
}

function renderChipCollection(container, emptyText) {
  container.textContent = '';

  if (state.pantry.length === 0) {
    const note = document.createElement('p');
    note.className = 'pantry-empty-note';
    note.textContent = emptyText;
    container.appendChild(note);
    return;
  }

  state.pantry.forEach((item, idx) => {
    const chip = document.createElement('span');
    chip.className = 'chip';

    const label = document.createElement('span');
    label.textContent = item;
    chip.appendChild(label);

    const canonical = normalizeIngredientName(item);
    if (canonical && canonical !== item.toLowerCase()) {
      const aliasTag = document.createElement('span');
      aliasTag.className = 'chip-alias-note';
      aliasTag.textContent = `(${canonical})`;
      chip.appendChild(aliasTag);
    }

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'chip-remove';
    removeBtn.setAttribute('aria-label', `Remove ${item}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => removePantryIndex(idx));
    chip.appendChild(removeBtn);

    container.appendChild(chip);
  });
}

function renderSuggestions() {
  const existingCanonical = new Set(state.pantry.map((item) => normalizeIngredientName(item)));

  els.suggestions.textContent = '';
  state.suggestions.forEach((suggestion) => {
    const added = existingCanonical.has(normalizeIngredientName(suggestion));
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-btn';
    btn.textContent = added ? `${suggestion} ✓` : `+ ${suggestion}`;
    btn.disabled = added;
    btn.addEventListener('click', () => {
      addIngredientsFromText(suggestion, els.errorBox, true);
    });
    els.suggestions.appendChild(btn);
  });

  els.pantryStapleGroups.textContent = '';
  STAPLE_GROUPS.forEach((group) => {
    const box = document.createElement('div');
    box.className = 'staple-group';
    const heading = document.createElement('h3');
    heading.textContent = group.title;
    const list = document.createElement('div');
    list.className = 'suggestions-list';

    group.items.forEach((item) => {
      const added = existingCanonical.has(normalizeIngredientName(item));
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'suggestion-btn';
      btn.textContent = added ? `${item} ✓` : `+ ${item}`;
      btn.disabled = added;
      btn.addEventListener('click', () => {
        addIngredientsFromText(item, els.pantryViewError, false);
      });
      list.appendChild(btn);
    });

    box.append(heading, list);
    els.pantryStapleGroups.appendChild(box);
  });
}

function renderRuleChipList(container, items, variantClass, emptyText, onRemove) {
  container.textContent = '';
  if (items.length === 0) {
    const note = document.createElement('p');
    note.className = 'pantry-empty-note';
    note.textContent = emptyText;
    container.appendChild(note);
    return;
  }

  items.forEach((item, idx) => {
    const chip = document.createElement('span');
    chip.className = `chip ${variantClass}`;

    const label = document.createElement('span');
    label.textContent = item;
    chip.appendChild(label);

    const removeBtn = document.createElement('button');
    removeBtn.type = 'button';
    removeBtn.className = 'chip-remove';
    removeBtn.setAttribute('aria-label', `Remove rule ${item}`);
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => onRemove(idx));
    chip.appendChild(removeBtn);

    container.appendChild(chip);
  });
}

function renderRulesEverywhere() {
  renderRuleChipList(
    els.mustIncludeChips,
    state.mustInclude,
    'chip-include',
    'No required foods set.',
    (idx) => removeRuleItem('include', idx)
  );
  renderRuleChipList(
    els.mustExcludeChips,
    state.mustExclude,
    'chip-exclude',
    'No excluded foods set.',
    (idx) => removeRuleItem('exclude', idx)
  );
}

function refreshResultsAfterRuleChange() {
  if (state.resultsMode === 'match' && state.pantry.length > 0) {
    runMatch();
    return;
  }
  if (
    state.resultsMode === 'browse' ||
    state.recipeQuery ||
    state.mustInclude.length > 0 ||
    state.mustExclude.length > 0 ||
    getEffectiveExcludedAllergens().length > 0
  ) {
    runBrowse({ q: state.recipeQuery });
    return;
  }
  if (state.pantry.length > 0 && state.hasSearched) {
    runMatch();
  }
}

function addRuleItems(kind, rawText) {
  const isInclude = kind === 'include';
  const targetList = isInclude ? state.mustInclude : state.mustExclude;
  const opposingList = isInclude ? state.mustExclude : state.mustInclude;
  const parts = String(rawText)
    .split(',')
    .map((p) => cleanText(p))
    .filter(Boolean);

  if (parts.length === 0) {
    setInlineError(els.rulesError, `Enter a food or group to ${isInclude ? 'include' : 'exclude'}.`);
    return false;
  }

  for (const part of parts) {
    if (part.length > 60) {
      setInlineError(els.rulesError, 'Each rule term must be 60 characters or fewer.');
      return false;
    }
    const canonical = normalizeIngredientName(part);
    const hasConflict = opposingList.some(
      (entry) => normalizeIngredientName(entry) === canonical
    );
    if (hasConflict) {
      setInlineError(
        els.rulesError,
        `"${part}" cannot be in both Must Include and Must Exclude.`
      );
      return false;
    }
  }

  setInlineError(els.rulesError, '');
  const existingCanonical = new Set(targetList.map((entry) => normalizeIngredientName(entry)));
  let addedCount = 0;

  for (const part of parts) {
    const canonical = normalizeIngredientName(part);
    if (!canonical || existingCanonical.has(canonical)) continue;
    if (targetList.length >= 10) {
      setInlineError(els.rulesError, 'You can set up to 10 items per rule list.');
      break;
    }
    existingCanonical.add(canonical);
    targetList.push(part);
    addedCount += 1;
  }

  if (addedCount > 0) {
    persistState();
    renderRulesEverywhere();
    refreshResultsAfterRuleChange();
  }
  return true;
}

function removeRuleItem(kind, index) {
  const list = kind === 'include' ? state.mustInclude : state.mustExclude;
  const [removed] = list.splice(index, 1);
  if (!removed) return;
  setInlineError(els.rulesError, '');
  persistState();
  renderRulesEverywhere();
  showToast(`Removed "${removed}" from ${kind === 'include' ? 'Must Include' : 'Must Exclude'}.`);
  refreshResultsAfterRuleChange();
}

function renderPantryEverywhere() {
  renderChipCollection(
    els.chips,
    'Your pantry is empty. Type ingredients above, pick a staple, or click Try an example.'
  );
  renderChipCollection(
    els.pantryViewList,
    'No pantry ingredients added yet.'
  );
  els.pantryViewCount.textContent =
    state.pantry.length === 1 ? '1 item' : `${state.pantry.length} items`;
  renderSuggestions();
  updateBadges();
}

/* ==================== RECIPE MATCHING & FILTERS ==================== */

function populateFilterOptions(recipes) {
  const meals = Array.from(new Set(recipes.map((r) => r.mealType))).sort();
  const cuisines = Array.from(new Set(recipes.map((r) => r.cuisine))).sort();

  const prevMeal = state.filters.mealType;
  els.filterMeal.textContent = '';
  const allMealOpt = document.createElement('option');
  allMealOpt.value = 'all';
  allMealOpt.textContent = 'All meals';
  els.filterMeal.appendChild(allMealOpt);
  meals.forEach((meal) => {
    const opt = document.createElement('option');
    opt.value = meal;
    opt.textContent = meal;
    els.filterMeal.appendChild(opt);
  });
  els.filterMeal.value = meals.includes(prevMeal) ? prevMeal : 'all';
  state.filters.mealType = els.filterMeal.value;

  const prevCuisine = state.filters.cuisine;
  els.filterCuisine.textContent = '';
  const allCuisineOpt = document.createElement('option');
  allCuisineOpt.value = 'all';
  allCuisineOpt.textContent = 'All cuisines';
  els.filterCuisine.appendChild(allCuisineOpt);
  cuisines.forEach((cuisine) => {
    const opt = document.createElement('option');
    opt.value = cuisine;
    opt.textContent = cuisine;
    els.filterCuisine.appendChild(opt);
  });
  els.filterCuisine.value = cuisines.includes(prevCuisine) ? prevCuisine : 'all';
  state.filters.cuisine = els.filterCuisine.value;
}

function countActiveFilters() {
  let count = 0;
  if (state.filters.search.trim()) count += 1;
  if (state.filters.mealType !== 'all') count += 1;
  if (state.filters.cuisine !== 'all') count += 1;
  if (state.filters.maxTime !== 'all') count += 1;
  if (state.filters.vegetarianOnly) count += 1;
  if (state.filters.veganOnly) count += 1;
  if (state.filters.exactOnly) count += 1;
  if (state.filters.allergenFreeOnly) count += 1;
  count += state.excludeAllergens.length;
  return count;
}

function resetAllFilters() {
  const hadAllergens = state.filters.allergenFreeOnly || state.excludeAllergens.length > 0;
  state.filters = {
    search: '',
    mealType: 'all',
    cuisine: 'all',
    maxTime: 'all',
    vegetarianOnly: false,
    veganOnly: false,
    exactOnly: false,
    allergenFreeOnly: false,
    sortBy: 'best-match',
  };
  state.excludeAllergens = [];
  els.filterSearch.value = '';
  els.filterMeal.value = 'all';
  els.filterCuisine.value = 'all';
  els.filterTime.value = 'all';
  els.sortRecipes.value = 'best-match';
  els.toggleVeg.setAttribute('aria-pressed', 'false');
  els.toggleVegan.setAttribute('aria-pressed', 'false');
  els.toggleExact.setAttribute('aria-pressed', 'false');
  syncAllergenFilterButtons();
  persistState();
  if (hadAllergens) {
    refreshResultsAfterRuleChange();
  } else {
    renderRecipesGrid();
  }
}

function getFilteredAndSortedRecipes() {
  const searchLower = state.filters.search.trim().toLowerCase();
  const maxTimeNum = state.filters.maxTime === 'all' ? null : Number(state.filters.maxTime);
  const excludedAllergens = getEffectiveExcludedAllergens();

  const filtered = state.recipes.filter((recipe) => {
    if (searchLower && !recipe.name.toLowerCase().includes(searchLower)) return false;
    if (state.filters.mealType !== 'all' && recipe.mealType !== state.filters.mealType) return false;
    if (state.filters.cuisine !== 'all' && recipe.cuisine !== state.filters.cuisine) return false;
    if (maxTimeNum !== null && recipe.totalTimeMinutes > maxTimeNum) return false;
    if (state.filters.vegetarianOnly && !(recipe.dietaryTags || []).includes('Vegetarian')) return false;
    if (state.filters.veganOnly && !(recipe.dietaryTags || []).includes('Vegan')) return false;
    if (state.filters.exactOnly && !recipe.isExactMatch) return false;
    if (excludedAllergens.length > 0) {
      const recipeAllergens = Array.isArray(recipe.allergens) ? recipe.allergens : [];
      if (excludedAllergens.some((a) => recipeAllergens.includes(a))) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  if (state.filters.sortBy === 'quickest') {
    sorted.sort(
      (a, b) =>
        a.totalTimeMinutes - b.totalTimeMinutes ||
        b.matchPercentage - a.matchPercentage ||
        a.name.localeCompare(b.name)
    );
  } else if (state.filters.sortBy === 'fewest-missing') {
    sorted.sort(
      (a, b) =>
        a.missingIngredients.length - b.missingIngredients.length ||
        b.matchPercentage - a.matchPercentage ||
        a.totalTimeMinutes - b.totalTimeMinutes ||
        a.name.localeCompare(b.name)
    );
  }
  return sorted;
}

function isRecipeMissingFullyInGrocery(recipe) {
  if (!recipe || recipe.missingIngredients.length === 0) return false;
  const grocerySet = new Set(state.grocery.map((item) => item.canonicalName));
  return recipe.missingIngredients.every((name) => grocerySet.has(name));
}

function renderRecipesGrid() {
  els.results.textContent = '';

  const activeFilterCount = countActiveFilters();
  els.filterActiveMeta.hidden = activeFilterCount === 0;
  if (activeFilterCount > 0) {
    els.filterActiveCount.textContent =
      activeFilterCount === 1 ? '1 filter active' : `${activeFilterCount} filters active`;
  }

  if (els.clearRecipeSearchBtn) {
    els.clearRecipeSearchBtn.hidden = !(state.resultsMode === 'browse' || state.recipeQuery);
  }

  if (els.resultsHeading) {
    els.resultsHeading.textContent =
      state.resultsMode === 'browse' ? 'Recipe Catalog Results' : 'Matching Recipes';
  }

  if (!state.hasSearched) {
    els.filterToolbar.hidden = true;
    const starter = document.createElement('div');
    starter.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'Ready when your kitchen is';
    const copy = document.createElement('p');
    copy.textContent =
      'Search any dish above by name, explore Top-9 Allergen-Free options, add ingredients you have at home, or try a curated pantry mix.';
    starter.append(title, copy);
    els.results.appendChild(starter);
    return;
  }

  const hasExcludedFilter =
    state.filters.allergenFreeOnly || state.excludeAllergens.length > 0;
  els.filterToolbar.hidden = state.recipes.length === 0 && !hasExcludedFilter;

  if (state.recipes.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent =
      state.resultsMode === 'browse'
        ? 'No recipes match that search or rule combination'
        : 'No matching recipes found';
    const copy = document.createElement('p');
    copy.textContent =
      state.mustInclude.length > 0 || state.mustExclude.length > 0 || getEffectiveExcludedAllergens().length > 0
        ? 'Your active Must Include, Must Exclude, or Allergen filters narrowed the catalog to 0 matches.'
        : 'None of the server recipes matched those criteria. Try another dish name, clear filters, or try an example pantry.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-secondary';
    btn.textContent = state.resultsMode === 'browse' ? 'Browse full catalog' : 'Try example pantry';
    btn.addEventListener('click', () => {
      if (state.resultsMode === 'browse') {
        state.recipeQuery = '';
        els.recipeSearchInput.value = '';
        state.mustInclude = [];
        state.mustExclude = [];
        persistState();
        renderRulesEverywhere();
        resetAllFilters();
        runBrowse({ q: '' });
      } else {
        els.exampleBtn.click();
      }
    });
    empty.append(title, copy, btn);
    els.results.appendChild(empty);
    return;
  }

  const visibleRecipes = getFilteredAndSortedRecipes();
  if (visibleRecipes.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'No recipes match your current filters';
    const copy = document.createElement('p');
    copy.textContent = `You have ${state.recipes.length} server-returned recipes, but your active search or filters narrowed the list to 0.`;
    const resetBtn = document.createElement('button');
    resetBtn.type = 'button';
    resetBtn.className = 'btn btn-primary';
    resetBtn.textContent = 'Reset all filters';
    resetBtn.addEventListener('click', resetAllFilters);
    empty.append(title, copy, resetBtn);
    els.results.appendChild(empty);
    return;
  }

  const showMatchMeta = state.resultsMode === 'match' || state.pantry.length > 0;
  visibleRecipes.forEach((recipe) => {
    const card = buildRecipeCard(recipe, {
      isFavorite: state.favoriteIds.includes(recipe.id),
      allMissingInGrocery: isRecipeMissingFullyInGrocery(recipe),
      showMatchMeta,
      targetServings: state.targetServings,
      onToggleFavorite: handleToggleFavorite,
      onOpenDetails: openRecipeDetailModal,
      onAddMissing: addMissingIngredientsFromRecipe,
    });
    els.results.appendChild(card);
  });
}

async function runMatch() {
  clearMatchError();
  closeAllAutocompletes();

  if (state.activeAbortController) {
    state.activeAbortController.abort();
  }
  const controller = new AbortController();
  state.activeAbortController = controller;

  let payloadIngredients = [...state.pantry];
  const pendingInput = els.input.value;

  if (pendingInput.length > 0) {
    if (pendingInput.trim().length === 0) {
      payloadIngredients = payloadIngredients.length > 0 ? payloadIngredients : [pendingInput];
    } else {
      const added = addIngredientsFromText(pendingInput, els.errorBox, true);
      if (!added) return;
      els.input.value = '';
      payloadIngredients = [...state.pantry];
    }
  }

  state.recipeQuery = '';
  if (els.recipeSearchInput) {
    els.recipeSearchInput.value = '';
  }
  state.isLoading = true;
  els.findBtn.disabled = true;
  els.findBtn.querySelector('.btn-label').textContent = 'Matching...';
  els.statusBox.textContent = 'Sending ingredients & meal rules to Express server...';
  renderLoadingSkeletons(els.results, 6);

  try {
    const excludeAllergens = getEffectiveExcludedAllergens();
    const data = await matchRecipesOnServer(payloadIngredients, {
      mustInclude: state.mustInclude,
      mustExclude: state.mustExclude,
      excludeAllergens,
      signal: controller.signal,
    });
    state.hasSearched = true;
    state.resultsMode = 'match';
    state.recipes = data.recipes;
    data.recipes.forEach((r) => state.favoritesCache.set(r.id, r));

    populateFilterOptions(data.recipes);
    const exactLabel = data.exactCount > 0 ? ` (${data.exactCount} exact)` : '';
    const ruleSummary = [];
    if (state.mustInclude.length > 0) ruleSummary.push(`must include: ${state.mustInclude.join(', ')}`);
    if (state.mustExclude.length > 0) ruleSummary.push(`excluding: ${state.mustExclude.join(', ')}`);
    if (excludeAllergens.length > 0) ruleSummary.push(`allergen-free filters applied`);
    const ruleSuffix = ruleSummary.length > 0 ? ` [${ruleSummary.join('; ')}]` : '';
    els.statusBox.textContent = `Showing ${data.count} matching recipe${data.count === 1 ? '' : 's'}${exactLabel} for ${data.ingredients.join(', ')}${ruleSuffix}.`;
    renderRecipesGrid();
  } catch (err) {
    if (err.name === 'AbortError') return;
    state.hasSearched = false;
    state.resultsMode = 'idle';
    state.recipes = [];
    els.filterToolbar.hidden = true;
    els.statusBox.textContent = 'Server rejected the request or could not be reached.';
    els.results.textContent = '';
    if (err instanceof ApiError) {
      showMatchError(err.message, err.status);
    } else {
      showMatchError('Could not connect to the PantryPal server. Please try again.');
    }
  } finally {
    state.isLoading = false;
    els.findBtn.disabled = false;
    els.findBtn.querySelector('.btn-label').textContent = 'Find Recipes';
  }
}

async function runBrowse({ q = '' } = {}) {
  clearMatchError();
  closeAllAutocompletes();

  if (state.activeAbortController) {
    state.activeAbortController.abort();
  }
  const controller = new AbortController();
  state.activeAbortController = controller;

  const trimmedQuery = cleanText(q);
  state.recipeQuery = trimmedQuery;
  state.isLoading = true;
  els.statusBox.textContent = trimmedQuery
    ? `Searching recipes for "${trimmedQuery}"...`
    : 'Loading recipes from Express server...';
  renderLoadingSkeletons(els.results, 6);

  try {
    const excludeAllergens = getEffectiveExcludedAllergens();
    const data = await browseRecipesOnServer({
      q: trimmedQuery,
      ingredients: state.pantry,
      mustInclude: state.mustInclude,
      mustExclude: state.mustExclude,
      excludeAllergens,
      signal: controller.signal,
    });
    state.hasSearched = true;
    state.resultsMode = 'browse';
    state.recipes = data.recipes;
    data.recipes.forEach((r) => state.favoritesCache.set(r.id, r));

    populateFilterOptions(data.recipes);
    const scopeLabel = trimmedQuery
      ? `matching "${trimmedQuery}"`
      : `from the ${data.totalCatalogCount}-recipe catalog`;
    els.statusBox.textContent = `Showing ${data.count} recipe${data.count === 1 ? '' : 's'} ${scopeLabel}.`;
    renderRecipesGrid();
  } catch (err) {
    if (err.name === 'AbortError') return;
    state.hasSearched = false;
    state.resultsMode = 'idle';
    state.recipes = [];
    els.filterToolbar.hidden = true;
    els.statusBox.textContent = 'Could not browse recipes from the server.';
    els.results.textContent = '';
    if (err instanceof ApiError) {
      showMatchError(err.message, err.status);
    } else {
      showMatchError('Could not connect to the PantryPal server. Please try again.');
    }
  } finally {
    state.isLoading = false;
  }
}

/* ==================== GROCERY LIST ==================== */

function addGroceryItemEntry(rawName, options = {}) {
  const cleaned = cleanText(rawName);
  if (!cleaned) {
    return { added: false, error: 'Please enter a grocery item name.' };
  }
  if (cleaned.length > 60) {
    return { added: false, error: 'Grocery item names must be 60 characters or fewer.' };
  }

  const canonical = normalizeIngredientName(cleaned);
  const existing = state.grocery.find((entry) => entry.canonicalName === canonical);
  const sourceRecipe = options.sourceRecipe || '';

  if (existing) {
    if (sourceRecipe && !existing.sources.includes(sourceRecipe)) {
      existing.sources.push(sourceRecipe);
    }
    return { added: false, merged: true };
  }

  state.grocery.push({
    id: `${canonical}-${Date.now()}-${Math.random().toString(16).slice(2, 6)}`,
    canonicalName: canonical,
    label: options.displayName || cleaned,
    category: options.category || categorizeIngredientName(canonical),
    purchased: false,
    sources: sourceRecipe ? [sourceRecipe] : [],
  });
  return { added: true };
}

function addMissingIngredientsFromRecipe(recipe, servingsOverride = null, addAllMode = false) {
  if (!recipe || !Array.isArray(recipe.missingIngredientDetails) || recipe.missingIngredientDetails.length === 0) {
    showToast(`${recipe.name} already has all required ingredients in your pantry.`);
    return;
  }

  const effectiveServings =
    Number.isInteger(servingsOverride) && servingsOverride >= 1
      ? servingsOverride
      : getEffectiveServingsForRecipe(recipe);

  let newlyAdded = 0;
  let mergedExisting = 0;

  recipe.missingIngredientDetails.forEach((detail) => {
    const scaledQty = scaleQuantityText(detail.quantity, recipe.servings, effectiveServings);
    const qtyText = [scaledQty, detail.unit].filter(Boolean).join(' ');
    const baseName = detail.displayName || detail.name;
    const labelWithQty = qtyText ? `${baseName} (${qtyText})` : baseName;

    const res = addGroceryItemEntry(detail.name, {
      displayName: labelWithQty,
      category: detail.category,
      sourceRecipe: recipe.name,
    });
    if (res.added) newlyAdded += 1;
    else if (res.merged) mergedExisting += 1;
  });

  if (newlyAdded > 0 || mergedExisting > 0) {
    persistState();
  }
  renderGroceryEverywhere();
  renderRecipesGrid();
  if (state.activeRecipeDetail && state.activeRecipeDetail.id === recipe.id) {
    renderRecipeDetailBody(state.activeRecipeDetail);
  }

  const scaleNote =
    effectiveServings !== recipe.servings ? ` (for ${effectiveServings} servings)` : '';
  const kindLabel = addAllMode ? 'key' : 'missing';

  if (newlyAdded > 0) {
    showToast(
      `Added ${newlyAdded} ${kindLabel} ingredient${newlyAdded === 1 ? '' : 's'} from ${recipe.name}${scaleNote}.`
    );
  } else if (mergedExisting > 0) {
    showToast(`All ${kindLabel} items for ${recipe.name} are already on your grocery list.`);
  }
}

function handleManualGrocerySubmit(inputEl, errorEl) {
  const value = inputEl.value;
  if (cleanText(value).length === 0) {
    setInlineError(errorEl, 'Enter an item name before adding it to your grocery list.');
    return;
  }
  const canonical = normalizeIngredientName(value);
  const duplicate = state.grocery.find((item) => item.canonicalName === canonical);
  if (duplicate) {
    setInlineError(errorEl, `"${duplicate.label}" is already on your grocery list.`);
    return;
  }
  const result = addGroceryItemEntry(value);
  if (result.error) {
    setInlineError(errorEl, result.error);
    return;
  }
  setInlineError(errorEl, '');
  inputEl.value = '';
  persistState();
  renderGroceryEverywhere();
  renderRecipesGrid();
  showToast(`Added "${cleanText(value)}" to grocery list.`);
}

function toggleGroceryItemPurchased(itemId) {
  const target = state.grocery.find((entry) => entry.id === itemId);
  if (!target) return;
  target.purchased = !target.purchased;
  persistState();
  renderGroceryEverywhere();
}

function removeGroceryItem(itemId) {
  const index = state.grocery.findIndex((entry) => entry.id === itemId);
  if (index === -1) return;
  const [removed] = state.grocery.splice(index, 1);
  persistState();
  renderGroceryEverywhere();
  renderRecipesGrid();
  if (state.activeRecipeDetail) {
    renderRecipeDetailBody(state.activeRecipeDetail);
  }
  showToast(`Removed "${removed.label}" from grocery list.`);
}

function renderGroceryEverywhere() {
  const total = state.grocery.length;
  const purchasedCount = state.grocery.filter((item) => item.purchased).length;
  const remainingCount = total - purchasedCount;
  const progressPct = total > 0 ? Math.round((purchasedCount / total) * 100) : 0;

  els.groceryProgressText.textContent = `${purchasedCount} of ${total} item${total === 1 ? '' : 's'} purchased`;
  els.groceryProgressFill.style.width = `${progressPct}%`;
  els.railProgressFill.style.width = `${progressPct}%`;
  els.railSummary.textContent =
    total === 0 ? 'No items yet' : `${remainingCount} remaining · ${purchasedCount} bought`;

  els.clearPurchasedBtn.disabled = purchasedCount === 0;
  els.clearGroceryBtn.disabled = total === 0;

  // Render contextual Discover rail
  els.railItems.textContent = '';
  if (total === 0) {
    const emptyRail = document.createElement('p');
    emptyRail.className = 'pantry-empty-note';
    emptyRail.textContent = 'Add missing ingredients from any recipe or type an item above.';
    els.railItems.appendChild(emptyRail);
  } else {
    state.grocery.forEach((item) => {
      const row = document.createElement('div');
      row.className = `grocery-row ${item.purchased ? 'is-purchased' : ''}`;

      const label = document.createElement('label');
      label.className = 'grocery-check-label';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'grocery-checkbox';
      checkbox.checked = item.purchased;
      checkbox.addEventListener('change', () => toggleGroceryItemPurchased(item.id));

      const copy = document.createElement('span');
      copy.className = 'grocery-item-copy';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'grocery-item-name';
      nameSpan.textContent = item.label;
      copy.appendChild(nameSpan);

      label.append(checkbox, copy);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-delete-btn';
      delBtn.setAttribute('aria-label', `Remove ${item.label}`);
      delBtn.appendChild(createTrashIcon(15));
      delBtn.addEventListener('click', () => removeGroceryItem(item.id));

      row.append(label, delBtn);
      els.railItems.appendChild(row);
    });
  }

  // Render full categorized Grocery List view
  els.groceryContainer.textContent = '';
  if (total === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'Your grocery list is clear';
    const copy = document.createElement('p');
    copy.textContent = 'Select "+ Add Missing" on any recipe or add items manually above to build your shopping checklist.';
    const backBtn = document.createElement('button');
    backBtn.type = 'button';
    backBtn.className = 'btn btn-secondary';
    backBtn.textContent = 'Discover recipes';
    backBtn.addEventListener('click', () => setActiveView('discover'));
    empty.append(title, copy, backBtn);
    els.groceryContainer.appendChild(empty);
    updateBadges();
    return;
  }

  CATEGORY_ORDER.forEach((category) => {
    const groupItems = state.grocery.filter((item) => item.category === category);
    if (groupItems.length === 0) return;

    const section = document.createElement('section');
    section.className = 'grocery-category';

    const heading = document.createElement('h2');
    heading.className = 'grocery-category-title';
    heading.textContent = `${category} (${groupItems.length})`;

    const ul = document.createElement('ul');
    ul.className = 'grocery-list';

    groupItems.forEach((item) => {
      const li = document.createElement('li');
      li.className = `grocery-row ${item.purchased ? 'is-purchased' : ''}`;

      const label = document.createElement('label');
      label.className = 'grocery-check-label';

      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.className = 'grocery-checkbox';
      checkbox.checked = item.purchased;
      checkbox.addEventListener('change', () => toggleGroceryItemPurchased(item.id));

      const copy = document.createElement('span');
      copy.className = 'grocery-item-copy';
      const nameSpan = document.createElement('span');
      nameSpan.className = 'grocery-item-name';
      nameSpan.textContent = item.label;
      copy.appendChild(nameSpan);

      if (item.sources.length > 0) {
        const srcSpan = document.createElement('span');
        srcSpan.className = 'grocery-item-source';
        srcSpan.textContent = `For: ${item.sources.join(', ')}`;
        copy.appendChild(srcSpan);
      }

      label.append(checkbox, copy);

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'icon-delete-btn';
      delBtn.setAttribute('aria-label', `Remove ${item.label}`);
      delBtn.appendChild(createTrashIcon(16));
      delBtn.addEventListener('click', () => removeGroceryItem(item.id));

      li.append(label, delBtn);
      ul.appendChild(li);
    });

    section.append(heading, ul);
    els.groceryContainer.appendChild(section);
  });

  updateBadges();
}

/* ==================== FAVORITES ==================== */

function handleToggleFavorite(recipe, buttonEl) {
  const idx = state.favoriteIds.indexOf(recipe.id);
  const willSave = idx === -1;

  if (willSave) {
    state.favoriteIds.push(recipe.id);
    state.favoritesCache.set(recipe.id, recipe);
    showToast(`Saved "${recipe.name}" to Favorites.`);
  } else {
    state.favoriteIds.splice(idx, 1);
    showToast(`Removed "${recipe.name}" from Favorites.`);
  }

  if (buttonEl) {
    buttonEl.classList.remove('is-popping');
    void buttonEl.offsetWidth;
    buttonEl.classList.add('is-popping');
  }

  persistState();
  updateBadges();
  renderRecipesGrid();
  if (state.activeRecipeDetail && state.activeRecipeDetail.id === recipe.id) {
    renderRecipeDetailBody(state.activeRecipeDetail);
  }
  if (state.activeView === 'favorites') {
    refreshAndRenderFavorites();
  }
}

async function refreshAndRenderFavorites() {
  els.favoritesGrid.textContent = '';

  if (state.favoriteIds.length === 0) {
    els.favoritesSubtitle.textContent = 'Save recipes you want to cook later with the heart button.';
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'No favorite recipes yet';
    const copy = document.createElement('p');
    copy.textContent = 'Tap the heart on any recipe card or inside recipe details to build your personal cookbook.';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn btn-primary';
    btn.textContent = 'Browse recipes';
    btn.addEventListener('click', () => setActiveView('discover'));
    empty.append(title, copy, btn);
    els.favoritesGrid.appendChild(empty);
    return;
  }

  els.favoritesSubtitle.textContent = `${state.favoriteIds.length} saved recipe${state.favoriteIds.length === 1 ? '' : 's'} synced with your current pantry.`;
  renderLoadingSkeletons(els.favoritesGrid, Math.min(state.favoriteIds.length, 4));

  const detailedFavorites = await Promise.all(
    state.favoriteIds.map(async (id) => {
      try {
        const fresh = await fetchRecipeById(id, state.pantry);
        state.favoritesCache.set(id, fresh);
        return fresh;
      } catch {
        return state.favoritesCache.get(id) || null;
      }
    })
  );

  els.favoritesGrid.textContent = '';
  const valid = detailedFavorites.filter(Boolean);
  if (valid.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'Saved recipes unavailable';
    const copy = document.createElement('p');
    copy.textContent = 'Could not load saved favorite recipes right now. Try refreshing or discovering recipes.';
    empty.append(title, copy);
    els.favoritesGrid.appendChild(empty);
    return;
  }
  valid.forEach((recipe) => {
    const card = buildRecipeCard(recipe, {
      isFavorite: true,
      allMissingInGrocery: isRecipeMissingFullyInGrocery(recipe),
      showMatchMeta: state.pantry.length > 0,
      targetServings: state.targetServings,
      onToggleFavorite: handleToggleFavorite,
      onOpenDetails: openRecipeDetailModal,
      onAddMissing: addMissingIngredientsFromRecipe,
    });
    els.favoritesGrid.appendChild(card);
  });
}

/* ==================== ACCESSIBLE DIALOGS ==================== */

function getFocusableElements(container) {
  return Array.from(
    container.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hidden && el.offsetParent !== null);
}

function handleModalFocusTrap(event, dialogEl, onClose) {
  if (event.key === 'Escape') {
    event.preventDefault();
    onClose();
    return;
  }
  if (event.key !== 'Tab') return;

  const focusables = getFocusableElements(dialogEl);
  if (focusables.length === 0) return;

  const first = focusables[0];
  const last = focusables[focusables.length - 1];

  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault();
    first.focus();
  }
}

function renderRecipeDetailBody(recipe, options = {}) {
  els.detailKicker.textContent = `${recipe.cuisine} · ${recipe.mealType}`;
  els.detailBody.textContent = '';

  const effectiveServings = getEffectiveServingsForRecipe(recipe);
  const hasPantry = state.pantry.length > 0;
  const allergens = Array.isArray(recipe.allergens) ? recipe.allergens : [];

  const hero = document.createElement('div');
  hero.className = 'detail-hero';

  const photoWrap = createRecipePhotoFrame(
    recipe.imageUrl,
    recipe.imageAlt || recipe.name,
    recipe.name,
    'detail-photo-wrap'
  );
  hero.appendChild(photoWrap);

  if (recipe.imageCredit) {
    const credit = document.createElement('p');
    credit.className = 'detail-credit';
    credit.textContent = `Photo: ${recipe.imageCredit}`;
    hero.appendChild(credit);
  }

  const title = document.createElement('h2');
  title.id = 'detail-title';
  title.className = 'detail-title';
  title.textContent = recipe.name;

  const desc = document.createElement('p');
  desc.className = 'muted-copy';
  desc.textContent = recipe.description;

  const stats = document.createElement('div');
  stats.className = 'detail-stats';

  const stepCount = Array.isArray(recipe.instructions) ? recipe.instructions.length : 0;
  const statTexts = [
    `Prep ${recipe.prepTimeMinutes} min`,
    `Cook ${recipe.cookTimeMinutes} min`,
    `Total ${recipe.totalTimeMinutes} min`,
    `${stepCount} steps`,
    allergens.length === 0 ? 'Allergen-Free (Top 9)' : `Allergens: ${allergens.join(', ')}`,
    ...(recipe.dietaryTags || []),
  ];
  statTexts.forEach((label) => {
    const pill = document.createElement('span');
    pill.className = 'stat-chip';
    pill.textContent = label;
    stats.appendChild(pill);
  });

  // Per-recipe interactive servings scaler
  const servingsBar = document.createElement('div');
  servingsBar.className = 'detail-servings-bar';

  const servingsCopy = document.createElement('div');
  servingsCopy.className = 'detail-servings-copy';
  const servingsTitle = document.createElement('strong');
  servingsTitle.textContent = `Cooking for ${effectiveServings} ${effectiveServings === 1 ? 'person' : 'people'}`;
  const servingsSub = document.createElement('span');
  servingsSub.textContent =
    effectiveServings !== recipe.servings
      ? `Ingredient quantities scaled from original ${recipe.servings}-serving recipe`
      : 'Original recipe yield · adjust to scale ingredients automatically';
  servingsCopy.append(servingsTitle, servingsSub);

  const stepper = document.createElement('div');
  stepper.className = 'servings-stepper';

  const decBtn = document.createElement('button');
  decBtn.type = 'button';
  decBtn.className = 'stepper-btn';
  decBtn.id = 'detail-servings-dec';
  decBtn.setAttribute('aria-label', 'Decrease servings');
  decBtn.textContent = '−';
  decBtn.disabled = effectiveServings <= 1;
  decBtn.addEventListener('click', () => {
    state.modalServingsByRecipe.set(recipe.id, Math.max(1, effectiveServings - 1));
    renderRecipeDetailBody(recipe, { focusStepper: 'dec' });
  });

  const stepValue = document.createElement('span');
  stepValue.className = 'stepper-value';
  stepValue.id = 'detail-servings-value';
  stepValue.textContent = effectiveServings === 1 ? '1 serving' : `${effectiveServings} servings`;

  const incBtn = document.createElement('button');
  incBtn.type = 'button';
  incBtn.className = 'stepper-btn';
  incBtn.id = 'detail-servings-inc';
  incBtn.setAttribute('aria-label', 'Increase servings');
  incBtn.textContent = '+';
  incBtn.disabled = effectiveServings >= 16;
  incBtn.addEventListener('click', () => {
    state.modalServingsByRecipe.set(recipe.id, Math.min(16, effectiveServings + 1));
    renderRecipeDetailBody(recipe, { focusStepper: 'inc' });
  });

  stepper.append(decBtn, stepValue, incBtn);
  servingsBar.append(servingsCopy, stepper);

  const actions = document.createElement('div');
  actions.className = 'detail-actions';

  const favSaved = state.favoriteIds.includes(recipe.id);
  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = `btn ${favSaved ? 'btn-primary' : 'btn-secondary'}`;
  favBtn.textContent = favSaved ? 'Saved in Favorites' : 'Save to Favorites';
  favBtn.addEventListener('click', () => handleToggleFavorite(recipe, favBtn));

  const addMissingBtn = document.createElement('button');
  addMissingBtn.type = 'button';
  addMissingBtn.className = 'btn btn-primary';
  if (hasPantry && recipe.missingIngredients.length === 0) {
    addMissingBtn.textContent = 'All Ingredients Available';
    addMissingBtn.disabled = true;
  } else if (isRecipeMissingFullyInGrocery(recipe)) {
    addMissingBtn.textContent = hasPantry
      ? 'Missing Items in Grocery List'
      : 'Ingredients in Grocery List';
    addMissingBtn.disabled = true;
  } else if (!hasPantry) {
    addMissingBtn.textContent = `Add All ${recipe.missingIngredientDetails.length} Ingredients to Grocery`;
    addMissingBtn.addEventListener('click', () =>
      addMissingIngredientsFromRecipe(recipe, effectiveServings, true)
    );
  } else {
    addMissingBtn.textContent = `Add ${recipe.missingIngredients.length} Missing Ingredient${recipe.missingIngredients.length === 1 ? '' : 's'}`;
    addMissingBtn.addEventListener('click', () =>
      addMissingIngredientsFromRecipe(recipe, effectiveServings, false)
    );
  }

  actions.append(addMissingBtn, favBtn);

  if (hasPantry) {
    const matchBadge = document.createElement('div');
    matchBadge.className = `match-badge ${recipe.isExactMatch ? 'is-exact' : 'is-partial'}`;
    matchBadge.appendChild(createMatchRing(recipe.matchPercentage, recipe.isExactMatch));
    const matchSpan = document.createElement('span');
    matchSpan.textContent = formatMatchStatusText(recipe);
    matchBadge.appendChild(matchSpan);
    hero.append(title, desc, matchBadge, stats, servingsBar, actions);
  } else {
    hero.append(title, desc, stats, servingsBar, actions);
  }

  // Ingredients section (scaled cleanly)
  const ingSection = document.createElement('section');
  ingSection.className = 'detail-section';
  const ingHeading = document.createElement('h3');
  ingHeading.textContent =
    effectiveServings !== recipe.servings
      ? `Ingredients (scaled for ${effectiveServings} ${effectiveServings === 1 ? 'person' : 'people'})`
      : 'Ingredients';
  const ingList = document.createElement('ul');
  ingList.className = 'detail-ingredients-list';

  (recipe.ingredients || []).forEach((ing) => {
    const li = document.createElement('li');
    li.className = !hasPantry
      ? 'detail-ingredient-row is-neutral'
      : `detail-ingredient-row ${ing.available ? 'is-available' : 'is-missing'}`;

    const nameSpan = document.createElement('span');
    const scaledQty = scaleQuantityText(ing.quantity, recipe.servings, effectiveServings);
    const qtyParts = [scaledQty, ing.unit].filter(Boolean).join(' ');
    const optText = ing.required ? '' : ' (optional garnish)';
    nameSpan.textContent = `${qtyParts ? `${qtyParts} ` : ''}${ing.displayName}${optText}`;

    const statusTag = document.createElement('span');
    statusTag.className = 'ingredient-status-tag';
    if (!hasPantry) {
      if (!ing.required) {
        const t = document.createElement('span');
        t.textContent = 'Optional';
        statusTag.appendChild(t);
      }
    } else if (ing.available) {
      statusTag.appendChild(createCheckIcon(14));
      const t = document.createElement('span');
      t.textContent = 'In pantry';
      statusTag.appendChild(t);
    } else if (!ing.required) {
      const t = document.createElement('span');
      t.textContent = 'Optional';
      statusTag.appendChild(t);
    } else {
      statusTag.appendChild(createPlusIcon(14));
      const t = document.createElement('span');
      t.textContent = 'Missing';
      statusTag.appendChild(t);
    }

    li.append(nameSpan, statusTag);
    ingList.appendChild(li);
  });
  ingSection.append(ingHeading, ingList);

  // Cooking Steps section with optional session checkoff
  const stepsSection = document.createElement('section');
  stepsSection.className = 'detail-section';
  const stepsHeading = document.createElement('h3');
  stepsHeading.textContent = `Cooking Steps (${stepCount})`;
  const stepsList = document.createElement('ol');
  stepsList.className = 'detail-steps-list';

  const checkedSet = state.checkedStepsByRecipe.get(recipe.id) || new Set();
  state.checkedStepsByRecipe.set(recipe.id, checkedSet);

  (recipe.instructions || []).forEach((stepText, idx) => {
    const li = document.createElement('li');
    li.className = `detail-step-item ${checkedSet.has(idx) ? 'is-done' : ''}`;

    const cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.className = 'step-check';
    cb.checked = checkedSet.has(idx);
    cb.setAttribute('aria-label', `Mark step ${idx + 1} complete`);
    cb.addEventListener('change', () => {
      if (cb.checked) checkedSet.add(idx);
      else checkedSet.delete(idx);
      li.classList.toggle('is-done', cb.checked);
      persistState();
    });

    const textSpan = document.createElement('span');
    textSpan.textContent = `${idx + 1}. ${stepText}`;

    li.append(cb, textSpan);
    stepsList.appendChild(li);
  });

  stepsSection.append(stepsHeading, stepsList);
  els.detailBody.append(hero, ingSection, stepsSection);

  if (options.focusStepper === 'dec' && !decBtn.disabled) {
    decBtn.focus();
  } else if (options.focusStepper === 'inc' && !incBtn.disabled) {
    incBtn.focus();
  }
}

async function openRecipeDetailModal(recipe, triggerEl) {
  state.modalOpenerEl = triggerEl || document.activeElement;
  state.activeRecipeDetail = recipe;
  renderRecipeDetailBody(recipe);

  els.recipeModalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  els.detailCloseBtn.focus();

  // Refresh latest pantry match state from server endpoint
  try {
    const fresh = await fetchRecipeById(recipe.id, state.pantry);
    if (state.activeRecipeDetail && state.activeRecipeDetail.id === fresh.id) {
      state.activeRecipeDetail = fresh;
      renderRecipeDetailBody(fresh);
    }
  } catch {
    // Keep already-rendered details if optional background refresh fails.
  }
}

function closeRecipeDetailModal() {
  els.recipeModalBackdrop.hidden = true;
  state.activeRecipeDetail = null;
  document.body.classList.remove('modal-open');
  if (state.modalOpenerEl && typeof state.modalOpenerEl.focus === 'function') {
    state.modalOpenerEl.focus();
  }
  state.modalOpenerEl = null;
}

function openConfirmDialog({ title, message, confirmLabel, onConfirm, triggerEl }) {
  state.modalOpenerEl = triggerEl || document.activeElement;
  state.confirmAction = onConfirm;
  els.confirmTitle.textContent = title;
  els.confirmMessage.textContent = message;
  els.confirmAcceptBtn.textContent = confirmLabel || 'Clear';
  els.confirmModalBackdrop.hidden = false;
  document.body.classList.add('modal-open');
  els.confirmCancelBtn.focus();
}

function closeConfirmDialog() {
  els.confirmModalBackdrop.hidden = true;
  state.confirmAction = null;
  document.body.classList.remove('modal-open');
  if (state.modalOpenerEl && typeof state.modalOpenerEl.focus === 'function') {
    state.modalOpenerEl.focus();
  }
  state.modalOpenerEl = null;
}

/* ==================== BOOTSTRAP & EVENT WIRING ==================== */

function handleFilterUpdate() {
  state.filters.search = els.filterSearch.value;
  state.filters.mealType = els.filterMeal.value;
  state.filters.cuisine = els.filterCuisine.value;
  state.filters.maxTime = els.filterTime.value;
  state.filters.sortBy = els.sortRecipes.value;
  persistState();
  renderRecipesGrid();
}

document.addEventListener('DOMContentLoaded', async () => {
  hydrateStateFromStorage();

  if (els.themeToggleBtn) {
    els.themeToggleBtn.addEventListener('click', () => {
      const nextTheme = getEffectiveTheme() === 'dark' ? 'light' : 'dark';
      state.themePreference = nextTheme;
      applyTheme(nextTheme, true);
    });
  }

  if (typeof window.matchMedia === 'function') {
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    if (typeof mediaQuery.addEventListener === 'function') {
      mediaQuery.addEventListener('change', (event) => {
        if (state.themePreference === null) {
          applyTheme(event.matches ? 'dark' : 'light', false);
        }
      });
    }
  }

  // Navigation listeners (top tabs, mobile bottom tabs, CTA links)
  els.navButtons.forEach((btn) => {
    btn.addEventListener('click', (event) => {
      if (btn.tagName === 'A') event.preventDefault();
      setActiveView(btn.dataset.viewTarget || 'discover');
    });
  });

  const initialHash = window.location.hash.replace('#', '');
  setActiveView(els.views[initialHash] ? initialHash : 'discover', false);

  // Direct recipe lookup & autocomplete
  createAutocompleteController({
    inputEl: els.recipeSearchInput,
    listboxEl: els.recipeListbox,
    optionPrefix: 'recipe-ac',
    getItems: (query) => getRankedRecipeSuggestions(query),
    onSelect: (item) => {
      els.recipeSearchInput.value = item.value;
      runBrowse({ q: item.value });
    },
    onEnterWithoutSelection: (event) => {
      event.preventDefault();
      runBrowse({ q: els.recipeSearchInput.value });
    },
  });

  els.recipeLookupForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runBrowse({ q: els.recipeSearchInput.value });
  });

  els.browseAllBtn.addEventListener('click', () => {
    els.recipeSearchInput.value = '';
    runBrowse({ q: '' });
  });

  els.clearRecipeSearchBtn.addEventListener('click', () => {
    els.recipeSearchInput.value = '';
    state.recipeQuery = '';
    if (state.pantry.length > 0) {
      runMatch();
    } else {
      state.resultsMode = 'idle';
      state.hasSearched = false;
      state.recipes = [];
      els.statusBox.textContent =
        'Add ingredients above and select Find Recipes, or search recipes directly by name.';
      renderRecipesGrid();
    }
  });

  els.quickAllergenFreeBtn.addEventListener('click', () => {
    state.filters.allergenFreeOnly = true;
    els.recipeSearchInput.value = '';
    syncAllergenFilterButtons();
    persistState();
    runBrowse({ q: '' });
  });

  els.quickDishBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const q = btn.dataset.recipeQuery || '';
      els.recipeSearchInput.value = q;
      runBrowse({ q });
    });
  });

  if (els.heroDishPill) {
    els.heroDishPill.addEventListener('click', () => {
      const q = els.heroDishPill.dataset.recipeQuery || '';
      if (!q) return;
      els.recipeSearchInput.value = q;
      runBrowse({ q });
    });
  }

  if (els.heroMedia) {
    els.heroMedia.addEventListener('mouseenter', () => {
      heroCarousel.isPaused = true;
    });
    els.heroMedia.addEventListener('mouseleave', () => {
      heroCarousel.isPaused = false;
    });
    els.heroMedia.addEventListener('focusin', () => {
      heroCarousel.isPaused = true;
    });
    els.heroMedia.addEventListener('focusout', () => {
      heroCarousel.isPaused = false;
    });
  }

  // Pantry input & combobox autocomplete
  createAutocompleteController({
    inputEl: els.input,
    listboxEl: els.listbox,
    optionPrefix: 'ac-option',
    getItems: (query) => getRankedIngredientSuggestions(query, state.pantry, false),
    onSelect: (item) => selectIngredientIntoPantry(item.value),
    onEnterWithoutSelection: (event) => {
      if (els.input.value.trim().length > 0) {
        event.preventDefault();
        if (addIngredientsFromText(els.input.value, els.errorBox, true)) {
          els.input.value = '';
          closeAllAutocompletes();
        }
      }
    },
  });

  // Must Include & Must Exclude comboboxes
  createAutocompleteController({
    inputEl: els.mustIncludeInput,
    listboxEl: els.mustIncludeListbox,
    optionPrefix: 'inc-ac',
    getItems: (query) => getRankedIngredientSuggestions(query, state.mustInclude, true),
    onSelect: (item) => {
      if (addRuleItems('include', item.value)) {
        els.mustIncludeInput.value = '';
        els.mustIncludeInput.focus();
      }
    },
    onEnterWithoutSelection: (event) => {
      if (els.mustIncludeInput.value.trim().length > 0) {
        event.preventDefault();
        if (addRuleItems('include', els.mustIncludeInput.value)) {
          els.mustIncludeInput.value = '';
        }
      }
    },
  });

  createAutocompleteController({
    inputEl: els.mustExcludeInput,
    listboxEl: els.mustExcludeListbox,
    optionPrefix: 'exc-ac',
    getItems: (query) => getRankedIngredientSuggestions(query, state.mustExclude, true),
    onSelect: (item) => {
      if (addRuleItems('exclude', item.value)) {
        els.mustExcludeInput.value = '';
        els.mustExcludeInput.focus();
      }
    },
    onEnterWithoutSelection: (event) => {
      if (els.mustExcludeInput.value.trim().length > 0) {
        event.preventDefault();
        if (addRuleItems('exclude', els.mustExcludeInput.value)) {
          els.mustExcludeInput.value = '';
        }
      }
    },
  });

  els.addIncludeBtn.addEventListener('click', () => {
    if (addRuleItems('include', els.mustIncludeInput.value)) {
      els.mustIncludeInput.value = '';
      closeAllAutocompletes();
      els.mustIncludeInput.focus();
    }
  });

  els.addExcludeBtn.addEventListener('click', () => {
    if (addRuleItems('exclude', els.mustExcludeInput.value)) {
      els.mustExcludeInput.value = '';
      closeAllAutocompletes();
      els.mustExcludeInput.focus();
    }
  });

  document.addEventListener('click', (event) => {
    if (!event.target.closest('.input-field-wrap')) {
      closeAllAutocompletes();
    }
  });

  els.addBtn.addEventListener('click', () => {
    if (addIngredientsFromText(els.input.value, els.errorBox, true)) {
      els.input.value = '';
      closeAllAutocompletes();
      els.input.focus();
    }
  });

  els.pantryForm.addEventListener('submit', (event) => {
    event.preventDefault();
    runMatch();
  });

  els.exampleBtn.addEventListener('click', () => {
    let nextIndex = Math.floor(Math.random() * EXAMPLE_MIXES.length);
    if (EXAMPLE_MIXES.length > 1 && nextIndex === state.lastExampleIndex) {
      nextIndex = (nextIndex + 1) % EXAMPLE_MIXES.length;
    }
    state.lastExampleIndex = nextIndex;
    const mix = EXAMPLE_MIXES[nextIndex];
    state.pantry = [...mix.items];
    els.input.value = '';
    els.recipeSearchInput.value = '';
    state.recipeQuery = '';
    clearMatchError();
    persistState();
    renderPantryEverywhere();
    showToast(`Loaded example mix: ${mix.name}`);
    runMatch();
  });

  const handleClearPantryClick = (triggerEl) => {
    openConfirmDialog({
      title: 'Clear your pantry?',
      message: 'This removes all entered pantry ingredients from your current kitchen list.',
      confirmLabel: 'Clear pantry',
      triggerEl,
      onConfirm: () => {
        state.pantry = [];
        state.recipes = [];
        state.hasSearched = false;
        state.resultsMode = 'idle';
        els.statusBox.textContent = 'Pantry cleared. Add ingredients above or search recipes by name.';
        persistState();
        renderPantryEverywhere();
        renderRecipesGrid();
        showToast('Cleared pantry ingredients.');
      },
    });
  };

  els.clearPantryBtn.addEventListener('click', () => handleClearPantryClick(els.clearPantryBtn));
  els.pantryViewClearBtn.addEventListener('click', () => handleClearPantryClick(els.pantryViewClearBtn));

  // My Pantry view form
  els.pantryViewForm.addEventListener('submit', (event) => {
    event.preventDefault();
    if (addIngredientsFromText(els.pantryViewInput.value, els.pantryViewError, false)) {
      els.pantryViewInput.value = '';
      showToast('Updated pantry ingredients.');
    }
  });

  els.pantryFindBtn.addEventListener('click', () => {
    setActiveView('discover');
    runMatch();
  });

  // Global servings control ("Person/Servings Count")
  els.targetServingsSelect.addEventListener('change', () => {
    const val = els.targetServingsSelect.value;
    state.targetServings = val === 'default' ? null : Number(val);
    state.modalServingsByRecipe.clear();
    persistState();
    renderRecipesGrid();
    if (state.activeRecipeDetail) {
      renderRecipeDetailBody(state.activeRecipeDetail);
    }
    if (state.activeView === 'favorites') {
      refreshAndRenderFavorites();
    }
  });

  // Filters & sorting
  els.filterSearch.addEventListener('input', handleFilterUpdate);
  els.filterMeal.addEventListener('change', handleFilterUpdate);
  els.filterCuisine.addEventListener('change', handleFilterUpdate);
  els.filterTime.addEventListener('change', handleFilterUpdate);
  els.sortRecipes.addEventListener('change', handleFilterUpdate);
  els.resetFiltersBtn.addEventListener('click', resetAllFilters);

  const togglePillHandler = (btn, key) => {
    btn.addEventListener('click', () => {
      state.filters[key] = !state.filters[key];
      btn.setAttribute('aria-pressed', String(state.filters[key]));
      persistState();
      renderRecipesGrid();
    });
  };
  togglePillHandler(els.toggleVeg, 'vegetarianOnly');
  togglePillHandler(els.toggleVegan, 'veganOnly');
  togglePillHandler(els.toggleExact, 'exactOnly');

  els.toggleAllergenFree.addEventListener('click', () => {
    state.filters.allergenFreeOnly = !state.filters.allergenFreeOnly;
    syncAllergenFilterButtons();
    persistState();
    refreshResultsAfterRuleChange();
  });

  els.allergenFilterPills.forEach((btn) => {
    btn.addEventListener('click', () => {
      const tokens = String(btn.dataset.allergen || '')
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      if (tokens.length === 0) return;
      const currentlyActive = tokens.every((tok) => state.excludeAllergens.includes(tok));
      if (currentlyActive) {
        state.excludeAllergens = state.excludeAllergens.filter((tok) => !tokens.includes(tok));
      } else {
        const nextSet = new Set([...state.excludeAllergens, ...tokens]);
        state.excludeAllergens = Array.from(nextSet);
      }
      syncAllergenFilterButtons();
      persistState();
      refreshResultsAfterRuleChange();
    });
  });

  // Grocery forms & clear actions
  els.railForm.addEventListener('submit', (event) => {
    event.preventDefault();
    handleManualGrocerySubmit(els.railInput, els.railError);
  });

  els.groceryAddForm.addEventListener('submit', (event) => {
    event.preventDefault();
    handleManualGrocerySubmit(els.groceryAddInput, els.groceryAddError);
  });

  els.clearPurchasedBtn.addEventListener('click', () => {
    state.grocery = state.grocery.filter((item) => !item.purchased);
    persistState();
    renderGroceryEverywhere();
    renderRecipesGrid();
    showToast('Cleared purchased items.');
  });

  els.clearGroceryBtn.addEventListener('click', () => {
    openConfirmDialog({
      title: 'Clear entire grocery list?',
      message: 'This deletes every remaining and purchased item from your grocery list.',
      confirmLabel: 'Clear list',
      triggerEl: els.clearGroceryBtn,
      onConfirm: () => {
        state.grocery = [];
        persistState();
        renderGroceryEverywhere();
        renderRecipesGrid();
        showToast('Cleared grocery list.');
      },
    });
  });

  // Modals: close, backdrop, focus trap, and document-level Escape fallback
  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    if (!els.confirmModalBackdrop.hidden) {
      event.preventDefault();
      closeConfirmDialog();
    } else if (!els.recipeModalBackdrop.hidden) {
      event.preventDefault();
      closeRecipeDetailModal();
    }
  });
  els.detailCloseBtn.addEventListener('click', closeRecipeDetailModal);
  els.recipeModalBackdrop.addEventListener('click', (event) => {
    if (event.target === els.recipeModalBackdrop) closeRecipeDetailModal();
  });
  els.recipeDialog.addEventListener('keydown', (event) => {
    handleModalFocusTrap(event, els.recipeDialog, closeRecipeDetailModal);
  });

  els.confirmCancelBtn.addEventListener('click', closeConfirmDialog);
  els.confirmAcceptBtn.addEventListener('click', () => {
    const fn = state.confirmAction;
    closeConfirmDialog();
    if (typeof fn === 'function') fn();
  });
  els.confirmModalBackdrop.addEventListener('click', (event) => {
    if (event.target === els.confirmModalBackdrop) closeConfirmDialog();
  });
  els.confirmDialog.addEventListener('keydown', (event) => {
    handleModalFocusTrap(event, els.confirmDialog, closeConfirmDialog);
  });

  // Initial renders
  renderPantryEverywhere();
  renderRulesEverywhere();
  renderRecipesGrid();
  renderGroceryEverywhere();

  // Fetch curated server vocabulary, recipe summaries & recipe count, then restore saved results
  try {
    const [catalog, healthRes] = await Promise.all([
      fetchIngredientsCatalog(),
      fetch('/api/health').then((r) => (r.ok ? r.json() : null)).catch(() => null),
    ]);
    if (catalog) {
      if (Array.isArray(catalog.suggestions)) state.suggestions = catalog.suggestions;
      if (Array.isArray(catalog.vocabulary)) state.vocabulary = catalog.vocabulary;
      if (catalog.aliases) state.aliases = catalog.aliases;
      if (catalog.categories) state.categories = catalog.categories;
      if (catalog.allergens) state.allergensMap = catalog.allergens;
      if (Array.isArray(catalog.recipeSummaries)) {
        state.recipeSummaries = catalog.recipeSummaries;
        startHeroSlideshow(catalog.recipeSummaries);
      }
      renderPantryEverywhere();
    }
    if (healthRes && Number.isInteger(healthRes.recipeCount)) {
      els.catalogCountLabel.textContent = `${healthRes.recipeCount} curated server recipes`;
      els.browseAllBtn.textContent = `Browse All (${healthRes.recipeCount})`;
    }
  } catch {
    // Graceful fallback to built-in suggestions if metadata fetch fails.
  }

  if (state.pantry.length > 0) {
    await runMatch();
  } else if (
    state.mustInclude.length > 0 ||
    state.mustExclude.length > 0 ||
    getEffectiveExcludedAllergens().length > 0
  ) {
    await runBrowse({ q: '' });
  }
});
