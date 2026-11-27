'use strict';

const {
  categorizeIngredient,
  normalizeIngredient,
  normalizeIngredientsList,
} = require('./ingredients');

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

  const matchPercentage =
    requiredNames.length > 0 ? Math.round((matchedIngredients.length / requiredNames.length) * 100) : 0;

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
    requiredIngredients: requiredNames,
    matchedIngredients,
    missingIngredients,
    missingIngredientDetails,
    ingredients: detailedIngredients,
    matchPercentage,
    isExactMatch: missingIngredients.length === 0,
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
 * Match a raw array of user ingredients against the recipe collection.
 * @param {string[]} rawIngredients
 * @param {Array<object>} recipes
 * @returns {{ ingredients: string[], count: number, exactCount: number, recipes: object[] }}
 */
function matchRecipes(rawIngredients, recipes) {
  const normalizedIngredients = normalizeIngredientsList(rawIngredients);
  const pantrySet = new Set(normalizedIngredients);

  const matched = [];
  for (const recipe of recipes) {
    const scored = scoreRecipe(recipe, pantrySet);
    if (scored) {
      matched.push(scored);
    }
  }

  matched.sort(compareMatchedRecipes);
  const exactCount = matched.filter((item) => item.isExactMatch).length;

  return {
    ingredients: normalizedIngredients,
    count: matched.length,
    exactCount,
    recipes: matched,
  };
}

module.exports = {
  compareMatchedRecipes,
  formatRecipeDetail,
  matchRecipes,
  scoreRecipe,
};
