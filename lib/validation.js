'use strict';

const { ALLERGEN_LIST } = require('./ingredients');

const MAX_BODY_BYTES = 16 * 1024;
const MAX_INGREDIENTS = 50;
const MAX_INGREDIENT_LENGTH = 60;
const CONTROL_CHARS_RE = /[\x00-\x1F\x7F]/;

/**
 * Validate an array of clean non-empty text strings under bounded size constraints.
 * @param {unknown} rawList
 * @param {{
 *   fieldName: string,
 *   allowEmpty?: boolean,
 *   maxItems?: number,
 *   maxLength?: number,
 *   emptyCode?: string,
 *   emptyMessage?: string,
 *   tooManyCode?: string,
 *   typeCode?: string,
 *   itemCode?: string,
 *   blankCode?: string,
 *   tooLongCode?: string,
 *   charsCode?: string
 * }} opts
 * @returns {{ ok: true, items: string[] } | { ok: false, status: number, code: string, message: string }}
 */
function validateStringArrayField(rawList, opts) {
  const maxItems = opts.maxItems || MAX_INGREDIENTS;
  const maxLength = opts.maxLength || MAX_INGREDIENT_LENGTH;

  if (!Array.isArray(rawList)) {
    return {
      ok: false,
      status: 400,
      code: opts.typeCode || 'INVALID_INGREDIENTS_TYPE',
      message: `The "${opts.fieldName}" property must be an array of ingredient strings.`,
    };
  }

  if (!opts.allowEmpty && rawList.length === 0) {
    return {
      ok: false,
      status: 400,
      code: opts.emptyCode || 'EMPTY_INGREDIENTS',
      message:
        opts.emptyMessage ||
        'Please provide at least one ingredient before searching for recipes.',
    };
  }

  if (rawList.length > maxItems) {
    return {
      ok: false,
      status: 400,
      code: opts.tooManyCode || 'TOO_MANY_INGREDIENTS',
      message: `You can submit up to ${maxItems} entries in "${opts.fieldName}" per request.`,
    };
  }

  const cleaned = [];
  for (let index = 0; index < rawList.length; index += 1) {
    const item = rawList[index];
    if (typeof item !== 'string') {
      return {
        ok: false,
        status: 400,
        code: opts.itemCode || 'INVALID_INGREDIENT_ITEM',
        message: `Each ingredient must be a text string (invalid entry at position ${index + 1}).`,
      };
    }

    if (CONTROL_CHARS_RE.test(item)) {
      return {
        ok: false,
        status: 400,
        code: opts.charsCode || 'INVALID_INGREDIENT_CHARACTERS',
        message: 'Ingredient names cannot contain control characters.',
      };
    }

    const trimmed = item.trim();
    if (trimmed.length === 0) {
      return {
        ok: false,
        status: 400,
        code: opts.blankCode || 'BLANK_INGREDIENT',
        message: 'Ingredients cannot be empty or whitespace only.',
      };
    }

    if (trimmed.length > maxLength) {
      return {
        ok: false,
        status: 400,
        code: opts.tooLongCode || 'INGREDIENT_TOO_LONG',
        message: `Each ingredient name must be ${maxLength} characters or fewer.`,
      };
    }

    cleaned.push(trimmed);
  }

  return { ok: true, items: cleaned };
}

/**
 * Validate the request body for POST /api/recipes/match.
 * Returns validated ingredients plus optional mustInclude, mustExclude, and excludeAllergens rules.
 * @param {unknown} body
 * @returns {{
 *   ok: true,
 *   ingredients: string[],
 *   mustInclude: string[],
 *   mustExclude: string[],
 *   excludeAllergens: string[]
 * } | { ok: false, status: number, code: string, message: string }}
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

  const ingredientsCheck = validateStringArrayField(body.ingredients, {
    fieldName: 'ingredients',
    allowEmpty: false,
  });
  if (!ingredientsCheck.ok) {
    return ingredientsCheck;
  }

  let mustInclude = [];
  if (body.mustInclude !== undefined) {
    const check = validateStringArrayField(body.mustInclude, {
      fieldName: 'mustInclude',
      allowEmpty: true,
      typeCode: 'INVALID_FILTER_RULE',
      itemCode: 'INVALID_FILTER_RULE',
      blankCode: 'INVALID_FILTER_RULE',
      tooLongCode: 'INVALID_FILTER_RULE',
      charsCode: 'INVALID_FILTER_RULE',
      tooManyCode: 'INVALID_FILTER_RULE',
    });
    if (!check.ok) return check;
    mustInclude = check.items;
  }

  let mustExclude = [];
  if (body.mustExclude !== undefined) {
    const check = validateStringArrayField(body.mustExclude, {
      fieldName: 'mustExclude',
      allowEmpty: true,
      typeCode: 'INVALID_FILTER_RULE',
      itemCode: 'INVALID_FILTER_RULE',
      blankCode: 'INVALID_FILTER_RULE',
      tooLongCode: 'INVALID_FILTER_RULE',
      charsCode: 'INVALID_FILTER_RULE',
      tooManyCode: 'INVALID_FILTER_RULE',
    });
    if (!check.ok) return check;
    mustExclude = check.items;
  }

  let excludeAllergens = [];
  if (body.excludeAllergens !== undefined) {
    const check = validateStringArrayField(body.excludeAllergens, {
      fieldName: 'excludeAllergens',
      allowEmpty: true,
      maxItems: 15,
      maxLength: 30,
      typeCode: 'INVALID_ALLERGEN_FILTER',
      itemCode: 'INVALID_ALLERGEN_FILTER',
      blankCode: 'INVALID_ALLERGEN_FILTER',
      tooLongCode: 'INVALID_ALLERGEN_FILTER',
      charsCode: 'INVALID_ALLERGEN_FILTER',
      tooManyCode: 'INVALID_ALLERGEN_FILTER',
    });
    if (!check.ok) return check;
    const validAllergens = new Set(ALLERGEN_LIST);
    const cleanedAllergens = [];
    for (const rawAllergen of check.items) {
      const lowered = rawAllergen.toLowerCase();
      if (!validAllergens.has(lowered)) {
        return {
          ok: false,
          status: 400,
          code: 'INVALID_ALLERGEN_FILTER',
          message: `Unsupported allergen filter "${rawAllergen}".`,
        };
      }
      cleanedAllergens.push(lowered);
    }
    excludeAllergens = cleanedAllergens;
  }

  return {
    ok: true,
    ingredients: ingredientsCheck.items,
    mustInclude,
    mustExclude,
    excludeAllergens,
  };
}

/**
 * Parse a comma-separated query string cleanly up to a bounded cap.
 * @param {unknown} rawParam
 * @param {number} [limit]
 * @returns {string[]}
 */
function parseCommaQueryList(rawParam, limit = MAX_INGREDIENTS) {
  if (typeof rawParam !== 'string' || !rawParam.trim()) {
    return [];
  }
  return rawParam
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item.length > 0 && item.length <= MAX_INGREDIENT_LENGTH && !CONTROL_CHARS_RE.test(item))
    .slice(0, limit);
}

module.exports = {
  MAX_BODY_BYTES,
  MAX_INGREDIENT_LENGTH,
  MAX_INGREDIENTS,
  parseCommaQueryList,
  validateMatchRequest,
  validateStringArrayField,
};
