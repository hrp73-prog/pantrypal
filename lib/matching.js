'use strict';

const {
  categorizeIngredient,
  cleanIngredientText,
  expandRuleTerm,
  getRecipeAllergens,
  normalizeIngredient,
  normalizeIngredientsList,
} = require('./ingredients');

/**
 * Check whether a recipe satisfies mustInclude, mustExclude, and excludeAllergens rules.
 * @param {object} recipe
 * @param {{
 *   mustInclude?: string[],
 *   mustExclude?: string[],
 *   excludeAllergens?: string[]
 * }} [rules]
 * @returns {boolean}
 */
function recipeMatchesRules(recipe, rules = {}) {
  const mustInclude = Array.isArray(rules.mustInclude) ? rules.mustInclude : [];
  const mustExclude = Array.isArray(rules.mustExclude) ? rules.mustExclude : [];
  const excludeAllergens = Array.isArray(rules.excludeAllergens) ? rules.excludeAllergens : [];

  const recipeAllergens = new Set(getRecipeAllergens(recipe));
  for (const allergen of excludeAllergens) {
    if (recipeAllergens.has(String(allergen).toLowerCase())) {
      return false;
    }
  }

  const ingredientSet = new Set(
    (recipe.ingredients || []).map((item) => normalizeIngredient(item.name)).filter(Boolean)
  );

  for (const rawRule of mustInclude) {
    const groupTerms = expandRuleTerm(rawRule, { isExclusion: false });
    if (groupTerms.length === 0) continue;
    const hasMatch = groupTerms.some((term) => ingredientSet.has(term));
    if (!hasMatch) return false;
  }

  for (const rawRule of mustExclude) {
    const cleaned = cleanIngredientText(rawRule);
    if (!cleaned) continue;
    if (recipeAllergens.has(cleaned)) return false;

    const groupTerms = expandRuleTerm(cleaned, { isExclusion: true });
    if (groupTerms.some((term) => ingredientSet.has(term))) {
      return false;
    }
    if (cleaned === 'nuts' && (recipeAllergens.has('peanuts') || recipeAllergens.has('tree-nuts'))) {
      return false;
    }
    if (cleaned === 'tree nuts' && recipeAllergens.has('tree-nuts')) {
      return false;
    }
    if ((cleaned === 'egg' || cleaned === 'eggs') && recipeAllergens.has('eggs')) {
      return false;
    }
  }

  return true;
}

/**
 * Format a recipe with ingredient availability and match percentage against a pantry Set or array.
 * Optional ingredients are included in detailedIngredients but do not affect matchPercentage.
 * @param {object} recipe
 * @param {Set<string>|string[]} [pantryInput]
 * @returns {object}
 */
function formatRecipeDetail(recipe, pantryInput = []) {
  const pantrySet =
    pantryInput instanceof Set ? pantryInput : new Set(normalizeIngredientsList(pantryInput));
  const requiredNames = [];
  const requiredSeen = new Set();
  const detailedIngredients = [];

  for (const item of recipe.ingredients) {
    const canonical = normalizeIngredient(item.name);
    const available = pantrySet.has(canonical);
    const isRequired = item.required !== false;

    if (isRequired && !requiredSeen.has(canonical)) {
      requiredSeen.add(canonical);
      requiredNames.push(canonical);
    }

    detailedIngredients.push({
      name: canonical,
      displayName: item.displayName || item.name,
      quantity: item.quantity || '',
      unit: item.unit || '',
      required: isRequired,
      available,
      category: item.category || categorizeIngredient(canonical),
    });
  }

  const matchedIngredients = requiredNames.filter((name) => pantrySet.has(name));
  const missingIngredients = requiredNames.filter((name) => !pantrySet.has(name));
  const missingIngredientDetails = missingIngredients.map((reqName) => {
    const sourceItem = detailedIngredients.find((entry) => entry.name === reqName && entry.required);
    return {
      name: reqName,
      displayName: sourceItem ? sourceItem.displayName : reqName,
      quantity: sourceItem ? sourceItem.quantity : '',
      unit: sourceItem ? sourceItem.unit : '',
      category: sourceItem ? sourceItem.category : categorizeIngredient(reqName),
    };
  });

  const hasPantry = pantrySet.size > 0;
  const matchPercentage =
    hasPantry && requiredNames.length > 0
      ? Math.round((matchedIngredients.length / requiredNames.length) * 100)
      : 0;

  return {
    id: recipe.id,
    name: recipe.name,
    description: recipe.description,
    imageUrl: recipe.imageUrl,
    imageAlt: recipe.imageAlt || recipe.name,
    imageCredit: recipe.imageCredit || '',
    prepTimeMinutes: recipe.prepTimeMinutes,
    cookTimeMinutes: recipe.cookTimeMinutes,
    totalTimeMinutes: (recipe.prepTimeMinutes || 0) + (recipe.cookTimeMinutes || 0),
    servings: recipe.servings,
    mealType: recipe.mealType,
    cuisine: recipe.cuisine,
    dietaryTags: Array.isArray(recipe.dietaryTags) ? recipe.dietaryTags : [],
    allergens: getRecipeAllergens(recipe),
    requiredIngredients: requiredNames,
    matchedIngredients,
    missingIngredients,
    missingIngredientDetails,
    ingredients: detailedIngredients,
    matchPercentage,
    isExactMatch: hasPantry && missingIngredients.length === 0,
    instructions: recipe.instructions,
  };
}

/**
 * Match a single recipe against a normalized user pantry Set.
 * Returns null if the recipe has zero required ingredients or zero overlap.
 * @param {object} recipe
 * @param {Set<string>} pantrySet
 * @returns {object|null}
 */
function scoreRecipe(recipe, pantrySet) {
  const detail = formatRecipeDetail(recipe, pantrySet);
  if (detail.requiredIngredients.length === 0 || detail.matchedIngredients.length === 0) {
    return null;
  }
  return detail;
}

/**
 * Deterministic comparator:
 * 1. Highest match percentage
 * 2. Fewest missing ingredients
 * 3. Shortest total preparation + cook time
 * 4. Alphabetical recipe name
 * @param {object} a
 * @param {object} b
 * @returns {number}
 */
function compareMatchedRecipes(a, b) {
  if (b.matchPercentage !== a.matchPercentage) {
    return b.matchPercentage - a.matchPercentage;
  }
  if (a.missingIngredients.length !== b.missingIngredients.length) {
    return a.missingIngredients.length - b.missingIngredients.length;
  }
  if (a.totalTimeMinutes !== b.totalTimeMinutes) {
    return a.totalTimeMinutes - b.totalTimeMinutes;
  }
  return a.name.localeCompare(b.name);
}

/**
 * Match a raw array of user ingredients against the recipe collection with optional rule filters.
 * @param {string[]} rawIngredients
 * @param {Array<object>} recipes
 * @param {{ mustInclude?: string[], mustExclude?: string[], excludeAllergens?: string[] }} [rules]
 * @returns {{
 *   ingredients: string[],
 *   mustInclude: string[],
 *   mustExclude: string[],
 *   excludeAllergens: string[],
 *   count: number,
 *   exactCount: number,
 *   recipes: object[]
 * }}
 */
function matchRecipes(rawIngredients, recipes, rules = {}) {
  const normalizedIngredients = normalizeIngredientsList(rawIngredients);
  const pantrySet = new Set(normalizedIngredients);

  const matched = [];
  for (const recipe of recipes) {
    if (!recipeMatchesRules(recipe, rules)) continue;
    const scored = scoreRecipe(recipe, pantrySet);
    if (scored) {
      matched.push(scored);
    }
  }

  matched.sort(compareMatchedRecipes);
  const exactCount = matched.filter((item) => item.isExactMatch).length;

  return {
    ingredients: normalizedIngredients,
    mustInclude: Array.isArray(rules.mustInclude) ? rules.mustInclude : [],
    mustExclude: Array.isArray(rules.mustExclude) ? rules.mustExclude : [],
    excludeAllergens: Array.isArray(rules.excludeAllergens) ? rules.excludeAllergens : [],
    count: matched.length,
    exactCount,
    recipes: matched,
  };
}

/**
 * Browse or search the full recipe catalog directly by name/cuisine/tags with optional pantry scoring & rules.
 * @param {Array<object>} recipes
 * @param {{
 *   q?: string,
 *   pantryIngredients?: string[],
 *   mustInclude?: string[],
 *   mustExclude?: string[],
 *   excludeAllergens?: string[]
 * }} [options]
 * @returns {{
 *   query: string,
 *   ingredients: string[],
 *   count: number,
 *   totalCatalogCount: number,
 *   recipes: object[]
 * }}
 */
function browseRecipes(recipes, options = {}) {
  const query = typeof options.q === 'string' ? options.q.trim().toLowerCase() : '';
  const pantryNormalized = normalizeIngredientsList(options.pantryIngredients || []);
  const pantrySet = new Set(pantryNormalized);

  const filtered = [];
  for (const recipe of recipes) {
    if (!recipeMatchesRules(recipe, options)) continue;
    if (query) {
      const nameLower = recipe.name.toLowerCase();
      const cuisineLower = (recipe.cuisine || '').toLowerCase();
      const mealLower = (recipe.mealType || '').toLowerCase();
      const descLower = (recipe.description || '').toLowerCase();
      const ingMatch = (recipe.ingredients || []).some((ing) =>
        `${ing.name} ${ing.displayName}`.toLowerCase().includes(query)
      );
      if (
        !nameLower.includes(query) &&
        !cuisineLower.includes(query) &&
        !mealLower.includes(query) &&
        !descLower.includes(query) &&
        !ingMatch
      ) {
        continue;
      }
    }
    filtered.push(formatRecipeDetail(recipe, pantrySet));
  }

  filtered.sort((a, b) => {
    if (query) {
      const aStarts = a.name.toLowerCase().startsWith(query) ? 1 : 0;
      const bStarts = b.name.toLowerCase().startsWith(query) ? 1 : 0;
      if (bStarts !== aStarts) return bStarts - aStarts;
      const aNameHit = a.name.toLowerCase().includes(query) ? 1 : 0;
      const bNameHit = b.name.toLowerCase().includes(query) ? 1 : 0;
      if (bNameHit !== aNameHit) return bNameHit - aNameHit;
    }
    if (pantrySet.size > 0 && b.matchPercentage !== a.matchPercentage) {
      return b.matchPercentage - a.matchPercentage;
    }
    return a.name.localeCompare(b.name);
  });

  return {
    query,
    ingredients: pantryNormalized,
    count: filtered.length,
    totalCatalogCount: recipes.length,
    recipes: filtered,
  };
}

module.exports = {
  browseRecipes,
  compareMatchedRecipes,
  formatRecipeDetail,
  matchRecipes,
  recipeMatchesRules,
  scoreRecipe,
};
