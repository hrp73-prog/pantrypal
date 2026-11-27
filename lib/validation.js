'use strict';

const MAX_BODY_BYTES = 16 * 1024;
const MAX_INGREDIENTS = 50;
const MAX_INGREDIENT_LENGTH = 60;
const CONTROL_CHARS_RE = /[\x00-\x1F\x7F]/;

/**
 * Validate the request body for POST /api/recipes/match.
 * Returns either { ok: true, ingredients: string[] } or { ok: false, status, code, message }.
 * @param {unknown} body
 * @returns {{ ok: true, ingredients: string[] } | { ok: false, status: number, code: string, message: string }}
 */
function validateMatchRequest(body) {
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_REQUEST_BODY',
      message: 'Request body must be a JSON object with an "ingredients" array.',
    };
  }

  if (!Object.prototype.hasOwnProperty.call(body, 'ingredients')) {
    return {
      ok: false,
      status: 400,
      code: 'MISSING_INGREDIENTS',
      message: 'The "ingredients" property is required.',
    };
  }

  if (!Array.isArray(body.ingredients)) {
    return {
      ok: false,
      status: 400,
      code: 'INVALID_INGREDIENTS_TYPE',
      message: 'The "ingredients" property must be an array of ingredient strings.',
    };
  }

  if (body.ingredients.length === 0) {
    return {
      ok: false,
      status: 400,
      code: 'EMPTY_INGREDIENTS',
      message: 'Please provide at least one ingredient before searching for recipes.',
    };
  }

  if (body.ingredients.length > MAX_INGREDIENTS) {
    return {
      ok: false,
      status: 400,
      code: 'TOO_MANY_INGREDIENTS',
      message: `You can submit up to ${MAX_INGREDIENTS} ingredients per request.`,
    };
  }

  const cleaned = [];
  for (let index = 0; index < body.ingredients.length; index += 1) {
    const item = body.ingredients[index];
    if (typeof item !== 'string') {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_INGREDIENT_ITEM',
        message: `Each ingredient must be a text string (invalid entry at position ${index + 1}).`,
      };
    }

    if (CONTROL_CHARS_RE.test(item)) {
      return {
        ok: false,
        status: 400,
        code: 'INVALID_INGREDIENT_CHARACTERS',
        message: 'Ingredient names cannot contain control characters.',
      };
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      return {
        ok: false,
        status: 400,
        code: 'BLANK_INGREDIENT',
        message: 'Ingredients cannot be empty or whitespace only.',
      };
    }

    if (trimmed.length > MAX_INGREDIENT_LENGTH) {
      return {
        ok: false,
        status: 400,
        code: 'INGREDIENT_TOO_LONG',
        message: `Each ingredient name must be ${MAX_INGREDIENT_LENGTH} characters or fewer.`,
      };
    }

    cleaned.push(trimmed);
  }

  return { ok: true, ingredients: cleaned };
}

module.exports = {
  MAX_BODY_BYTES,
  MAX_INGREDIENT_LENGTH,
  MAX_INGREDIENTS,
  validateMatchRequest,
};
