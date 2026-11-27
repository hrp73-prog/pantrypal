'use strict';

/**
 * Custom error representing a structured JSON failure from the PantryPal API.
 */
export class ApiError extends Error {
  /**
   * @param {string} message
   * @param {number} status
   * @param {string} code
   */
  constructor(message, status, code) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/**
 * Parse a JSON response safely without throwing on unexpected non-JSON bodies.
 * @param {Response} response
 * @returns {Promise<any>}
 */
async function parseJsonSafely(response) {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

/**
 * Fetch curated ingredient suggestions and autocomplete vocabulary.
 * @returns {Promise<{ suggestions: string[], vocabulary: string[] }>}
 */
export async function fetchIngredientsCatalog() {
  const response = await fetch('/api/ingredients', {
    headers: { Accept: 'application/json' },
  });
  const payload = await parseJsonSafely(response);
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || 'Unable to load ingredient suggestions.',
      response.status,
      payload?.error?.code || 'CATALOG_ERROR'
    );
  }
  return payload;
}

/**
 * Send pantry ingredients to POST /api/recipes/match and return server-scored results.
 * @param {string[]} ingredients
 * @param {{ signal?: AbortSignal }} [options]
 * @returns {Promise<{ ingredients: string[], count: number, exactCount: number, recipes: any[] }>}
 */
export async function matchRecipesOnServer(ingredients, options = {}) {
  const response = await fetch('/api/recipes/match', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({ ingredients }),
    signal: options.signal,
  });

  const payload = await parseJsonSafely(response);
  if (!response.ok) {
    const message =
      payload?.error?.message ||
      `Server returned ${response.status} while matching recipes.`;
    const code = payload?.error?.code || 'SERVER_ERROR';
    throw new ApiError(message, response.status, code);
  }

  return payload;
}

/**
 * Retrieve details for a single recipe by ID, scored against current pantry items.
 * @param {string} recipeId
 * @param {string[]} [pantryIngredients]
 * @returns {Promise<any>}
 */
export async function fetchRecipeById(recipeId, pantryIngredients = []) {
  const query =
    pantryIngredients.length > 0
      ? `?ingredients=${encodeURIComponent(pantryIngredients.join(','))}`
      : '';
  const response = await fetch(`/api/recipes/${encodeURIComponent(recipeId)}${query}`, {
    headers: { Accept: 'application/json' },
  });
  const payload = await parseJsonSafely(response);
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || 'Could not load recipe details.',
      response.status,
      payload?.error?.code || 'RECIPE_LOAD_ERROR'
    );
  }
  return payload.recipe;
}
