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
 * Fetch curated ingredient suggestions, vocabulary, allergens, and recipe summaries.
 * @returns {Promise<{
 *   suggestions: string[],
 *   vocabulary: string[],
 *   aliases: Record<string, string>,
 *   categories: Record<string, string>,
 *   allergens?: Record<string, string>,
 *   recipeSummaries?: Array<object>
 * }>}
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
 * Send pantry ingredients and optional must-include/exclude/allergen rules to POST /api/recipes/match.
 * @param {string[]} ingredients
 * @param {{
 *   mustInclude?: string[],
 *   mustExclude?: string[],
 *   excludeAllergens?: string[],
 *   signal?: AbortSignal
 * }} [options]
 * @returns {Promise<{ ingredients: string[], count: number, exactCount: number, recipes: any[] }>}
 */
export async function matchRecipesOnServer(ingredients, options = {}) {
  const body = { ingredients };
  if (Array.isArray(options.mustInclude) && options.mustInclude.length > 0) {
    body.mustInclude = options.mustInclude;
  }
  if (Array.isArray(options.mustExclude) && options.mustExclude.length > 0) {
    body.mustExclude = options.mustExclude;
  }
  if (Array.isArray(options.excludeAllergens) && options.excludeAllergens.length > 0) {
    body.excludeAllergens = options.excludeAllergens;
  }

  const response = await fetch('/api/recipes/match', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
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
 * Browse or search all recipes directly by recipe name/query with optional pantry scoring & rules.
 * @param {{
 *   q?: string,
 *   ingredients?: string[],
 *   mustInclude?: string[],
 *   mustExclude?: string[],
 *   excludeAllergens?: string[],
 *   signal?: AbortSignal
 * }} [options]
 * @returns {Promise<{ query: string, count: number, totalCatalogCount: number, recipes: any[] }>}
 */
export async function browseRecipesOnServer(options = {}) {
  const params = new URLSearchParams();
  if (options.q && String(options.q).trim()) {
    params.set('q', String(options.q).trim());
  }
  if (Array.isArray(options.ingredients) && options.ingredients.length > 0) {
    params.set('ingredients', options.ingredients.join(','));
  }
  if (Array.isArray(options.mustInclude) && options.mustInclude.length > 0) {
    params.set('mustInclude', options.mustInclude.join(','));
  }
  if (Array.isArray(options.mustExclude) && options.mustExclude.length > 0) {
    params.set('mustExclude', options.mustExclude.join(','));
  }
  if (Array.isArray(options.excludeAllergens) && options.excludeAllergens.length > 0) {
    params.set('excludeAllergens', options.excludeAllergens.join(','));
  }

  const qs = params.toString();
  const response = await fetch(`/api/recipes${qs ? `?${qs}` : ''}`, {
    headers: { Accept: 'application/json' },
    signal: options.signal,
  });

  const payload = await parseJsonSafely(response);
  if (!response.ok) {
    throw new ApiError(
      payload?.error?.message || 'Could not browse recipes from the server.',
      response.status,
      payload?.error?.code || 'BROWSE_ERROR'
    );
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
