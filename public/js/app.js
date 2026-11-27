import { ApiError, fetchIngredientsCatalog, matchRecipesOnServer } from './api.js';

const state = {
  pantry: [],
  recipes: [],
  suggestions: ['Eggs', 'Rice', 'Pasta', 'Tomatoes', 'Spinach', 'Onion', 'Garlic', 'Potatoes'],
  isLoading: false,
  hasSearched: false,
  activeAbortController: null,
};

const els = {
  form: document.getElementById('pantry-form'),
  input: document.getElementById('ingredient-input'),
  addBtn: document.getElementById('add-ingredient-btn'),
  findBtn: document.getElementById('find-recipes-btn'),
  exampleBtn: document.getElementById('try-example-btn'),
  chips: document.getElementById('pantry-chips'),
  suggestions: document.getElementById('ingredient-suggestions'),
  errorBox: document.getElementById('match-error'),
  statusBox: document.getElementById('match-status'),
  results: document.getElementById('recipe-results'),
};

function clearError() {
  els.errorBox.hidden = true;
  els.errorBox.textContent = '';
}

function showError(message, status) {
  els.errorBox.hidden = false;
  els.errorBox.textContent = status ? `Error (${status}): ${message}` : message;
}

function addIngredientsFromText(rawText) {
  const parts = String(rawText)
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 0) {
    showError('Enter at least one ingredient name to add it to your pantry.');
    return false;
  }

  clearError();
  for (const part of parts) {
    const normalized = part.replace(/\s+/g, ' ');
    const exists = state.pantry.some((item) => item.toLowerCase() === normalized.toLowerCase());
    if (!exists) {
      state.pantry.push(normalized);
    }
  }
  renderPantry();
  return true;
}

function renderPantry() {
  els.chips.textContent = '';

  if (state.pantry.length === 0) {
    const emptyNote = document.createElement('p');
    emptyNote.className = 'pantry-empty-note';
    emptyNote.textContent = 'Your pantry is empty. Add ingredients above or try a sample pantry.';
    els.chips.appendChild(emptyNote);
  } else {
    state.pantry.forEach((item, index) => {
      const chip = document.createElement('span');
      chip.className = 'chip';

      const label = document.createElement('span');
      label.textContent = item;

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'chip-remove';
      removeBtn.setAttribute('aria-label', `Remove ${item}`);
      removeBtn.textContent = '×';
      removeBtn.addEventListener('click', () => {
        state.pantry.splice(index, 1);
        renderPantry();
      });

      chip.append(label, removeBtn);
      els.chips.appendChild(chip);
    });
  }

  renderSuggestions();
}

function renderSuggestions() {
  els.suggestions.textContent = '';
  state.suggestions.forEach((suggestion) => {
    const alreadyAdded = state.pantry.some(
      (item) => item.toLowerCase() === suggestion.toLowerCase()
    );
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'suggestion-btn';
    btn.textContent = alreadyAdded ? `${suggestion} (added)` : `+ ${suggestion}`;
    btn.disabled = alreadyAdded;
    btn.addEventListener('click', () => {
      addIngredientsFromText(suggestion);
    });
    els.suggestions.appendChild(btn);
  });
}

function renderResults() {
  els.results.textContent = '';

  if (!state.hasSearched) {
    return;
  }

  if (state.recipes.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'empty-card';
    const title = document.createElement('h3');
    title.textContent = 'No matching recipes found';
    const copy = document.createElement('p');
    copy.textContent =
      'None of our recipes use those ingredients yet. Try adding staple ingredients such as tomatoes, pasta, rice, eggs, or chickpeas.';
    empty.append(title, copy);
    els.results.appendChild(empty);
    return;
  }

  state.recipes.forEach((recipe) => {
    const card = document.createElement('article');
    card.className = 'recipe-card';

    const imgWrap = document.createElement('div');
    imgWrap.className = 'recipe-media';
    const img = document.createElement('img');
    img.src = recipe.imageUrl;
    img.alt = recipe.imageAlt || recipe.name;
    img.loading = 'lazy';
    img.addEventListener('error', () => {
      imgWrap.classList.add('is-fallback');
      img.remove();
    });
    imgWrap.appendChild(img);

    const body = document.createElement('div');
    body.className = 'recipe-body';

    const badge = document.createElement('span');
    badge.className = `match-badge ${recipe.isExactMatch ? 'is-exact' : 'is-partial'}`;
    badge.textContent = recipe.isExactMatch
      ? `${recipe.matchPercentage}% — You have everything`
      : `${recipe.matchPercentage}% — Missing ${recipe.missingIngredients.length}`;

    const title = document.createElement('h3');
    title.textContent = recipe.name;

    const meta = document.createElement('p');
    meta.className = 'recipe-meta';
    meta.textContent = `${recipe.cuisine} · ${recipe.mealType} · ${recipe.totalTimeMinutes} min · ${recipe.servings} servings`;

    const desc = document.createElement('p');
    desc.className = 'recipe-desc';
    desc.textContent = recipe.description;

    const missingLine = document.createElement('p');
    missingLine.className = 'recipe-missing';
    missingLine.textContent =
      recipe.missingIngredients.length === 0
        ? 'All required ingredients are in your pantry.'
        : `Missing: ${recipe.missingIngredients.join(', ')}`;

    body.append(badge, title, meta, desc, missingLine);
    card.append(imgWrap, body);
    els.results.appendChild(card);
  });
}

async function runMatch() {
  clearError();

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
      const added = addIngredientsFromText(pendingInput);
      if (added) {
        els.input.value = '';
        payloadIngredients = [...state.pantry];
      }
    }
  }

  state.isLoading = true;
  els.findBtn.disabled = true;
  els.statusBox.textContent = 'Checking recipes with server...';

  try {
    const data = await matchRecipesOnServer(payloadIngredients, { signal: controller.signal });
    state.hasSearched = true;
    state.recipes = data.recipes;
    els.statusBox.textContent = `Found ${data.count} matching recipe${data.count === 1 ? '' : 's'} for ${data.ingredients.join(', ')}.`;
    renderResults();
  } catch (err) {
    if (err.name === 'AbortError') return;
    state.hasSearched = true;
    state.recipes = [];
    renderResults();
    els.statusBox.textContent = '';
    if (err instanceof ApiError) {
      showError(err.message, err.status);
    } else {
      showError('Could not reach the PantryPal server. Please try again.');
    }
  } finally {
    state.isLoading = false;
    els.findBtn.disabled = false;
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  renderPantry();

  els.addBtn.addEventListener('click', () => {
    if (addIngredientsFromText(els.input.value)) {
      els.input.value = '';
      els.input.focus();
    }
  });

  els.form.addEventListener('submit', (event) => {
    event.preventDefault();
    runMatch();
  });

  els.input.addEventListener('keydown', (event) => {
    if (event.key === 'Enter' && els.input.value.trim().length > 0) {
      event.preventDefault();
      if (addIngredientsFromText(els.input.value)) {
        els.input.value = '';
      }
    }
  });

  els.exampleBtn.addEventListener('click', () => {
    state.pantry = ['Pasta', 'Tomatoes', 'Garlic', 'Spinach'];
    els.input.value = '';
    renderPantry();
    runMatch();
  });

  try {
    const catalog = await fetchIngredientsCatalog();
    if (Array.isArray(catalog?.suggestions) && catalog.suggestions.length > 0) {
      state.suggestions = catalog.suggestions;
      renderSuggestions();
    }
  } catch {
    // Keep built-in suggestion defaults if catalog prefetch fails.
  }
});
