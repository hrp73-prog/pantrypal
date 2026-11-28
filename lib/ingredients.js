'use strict';

/**
 * Explicit dictionary mapping common ingredient aliases, plurals, and regional
 * terms to canonical recipe ingredient names.
 */
const INGREDIENT_ALIASES = Object.freeze({
  'all purpose flour': 'flour',
  'all-purpose flour': 'flour',
  'plain flour': 'flour',
  'wheat flour': 'flour',
  apples: 'apple',
  avocados: 'avocado',
  bananas: 'banana',
  'basil leaves': 'basil',
  'fresh basil': 'basil',
  'bell peppers': 'bell pepper',
  'red bell pepper': 'bell pepper',
  'red bell peppers': 'bell pepper',
  'green bell pepper': 'bell pepper',
  'green bell peppers': 'bell pepper',
  'yellow bell pepper': 'bell pepper',
  capsicum: 'bell pepper',
  capsicums: 'bell pepper',
  'black beans': 'black bean',
  'canned black beans': 'black bean',
  'sandwich bread': 'bread',
  'sourdough bread': 'bread',
  sourdough: 'bread',
  toast: 'bread',
  'broccoli florets': 'broccoli',
  'unsalted butter': 'butter',
  'salted butter': 'butter',
  'cannellini beans': 'cannellini bean',
  'white beans': 'cannellini bean',
  'white bean': 'cannellini bean',
  carrots: 'carrot',
  'cheddar cheese': 'cheddar',
  'sharp cheddar': 'cheddar',
  'chicken breast': 'chicken',
  'chicken breasts': 'chicken',
  'chicken thigh': 'chicken',
  'chicken thighs': 'chicken',
  chickpeas: 'chickpea',
  'garbanzo bean': 'chickpea',
  'garbanzo beans': 'chickpea',
  'canned chickpeas': 'chickpea',
  'chili powder': 'chili powder',
  'red chili flakes': 'chili flakes',
  'red pepper flakes': 'chili flakes',
  'crushed red pepper': 'chili flakes',
  'coriander leaves': 'cilantro',
  'fresh cilantro': 'cilantro',
  'fresh coriander': 'cilantro',
  'coconut milk': 'coconut milk',
  'sweet corn': 'corn',
  'corn kernels': 'corn',
  cucumbers: 'cucumber',
  'cumin seeds': 'cumin',
  'ground cumin': 'cumin',
  eggs: 'egg',
  'large egg': 'egg',
  'large eggs': 'egg',
  'feta cheese': 'feta',
  'garlic clove': 'garlic',
  'garlic cloves': 'garlic',
  'minced garlic': 'garlic',
  'fresh ginger': 'ginger',
  'ginger root': 'ginger',
  'greek yogurt': 'yogurt',
  'plain yogurt': 'yogurt',
  'green onions': 'green onion',
  scallion: 'green onion',
  scallions: 'green onion',
  'spring onion': 'green onion',
  'spring onions': 'green onion',
  'green peas': 'peas',
  'frozen peas': 'peas',
  jalapenos: 'jalapeno',
  'jalapeno pepper': 'jalapeno',
  'jalapeno peppers': 'jalapeno',
  lemons: 'lemon',
  'lemon juice': 'lemon',
  lentils: 'lentil',
  'red lentils': 'lentil',
  'red lentil': 'lentil',
  'brown lentils': 'lentil',
  'green lentils': 'lentil',
  limes: 'lime',
  'lime juice': 'lime',
  'mozzarella cheese': 'mozzarella',
  'fresh mozzarella': 'mozzarella',
  mushrooms: 'mushroom',
  'button mushrooms': 'mushroom',
  'cremini mushrooms': 'mushroom',
  'rice noodles': 'noodles',
  'ramen noodles': 'noodles',
  'egg noodles': 'noodles',
  'soba noodles': 'noodles',
  'udon noodles': 'noodles',
  udon: 'noodles',
  linguine: 'pasta',
  aubergine: 'eggplant',
  eggplants: 'eggplant',
  'kidney beans': 'kidney bean',
  rajma: 'kidney bean',
  cashews: 'cashew',
  'fresh thyme': 'thyme',
  'ricotta cheese': 'ricotta',
  'rolled oats': 'oats',
  'old fashioned oats': 'oats',
  'extra virgin olive oil': 'olive oil',
  'extra-virgin olive oil': 'olive oil',
  onions: 'onion',
  'yellow onion': 'onion',
  'yellow onions': 'onion',
  'white onion': 'onion',
  'red onions': 'red onion',
  'paneer cheese': 'paneer',
  spaghetti: 'pasta',
  penne: 'pasta',
  fusilli: 'pasta',
  rigatoni: 'pasta',
  fettuccine: 'pasta',
  macaroni: 'pasta',
  pappardelle: 'pasta',
  'peanut butter': 'peanut butter',
  peanuts: 'peanut',
  'pita bread': 'pita',
  'pita pockets': 'pita',
  potatoes: 'potato',
  'russet potato': 'potato',
  'russet potatoes': 'potato',
  'yukon gold potato': 'potato',
  'yukon gold potatoes': 'potato',
  'parmesan cheese': 'parmesan',
  parmigiano: 'parmesan',
  'basmati rice': 'rice',
  'jasmine rice': 'rice',
  'white rice': 'rice',
  'cooked rice': 'rice',
  'arborio rice': 'arborio rice',
  'salmon fillet': 'salmon',
  'salmon fillets': 'salmon',
  'sesame oil': 'sesame oil',
  'sesame seeds': 'sesame seeds',
  'soy sauce': 'soy sauce',
  'baby spinach': 'spinach',
  'fresh spinach': 'spinach',
  'spinach leaves': 'spinach',
  'sweet potatoes': 'sweet potato',
  'firm tofu': 'tofu',
  'extra firm tofu': 'tofu',
  tomatoes: 'tomato',
  'roma tomato': 'tomato',
  'roma tomatoes': 'tomato',
  'cherry tomatoes': 'tomato',
  'cherry tomato': 'tomato',
  'diced tomatoes': 'canned tomatoes',
  'crushed tomatoes': 'canned tomatoes',
  'tomato sauce': 'tomato sauce',
  'tomato paste': 'tomato paste',
  tortillas: 'tortilla',
  'flour tortilla': 'tortilla',
  'flour tortillas': 'tortilla',
  'corn tortilla': 'tortilla',
  'corn tortillas': 'tortilla',
  'canned tuna': 'tuna',
  'vegetable broth': 'broth',
  'chicken broth': 'broth',
  'vegetable stock': 'broth',
  zucchinis: 'zucchini',
  courgette: 'zucchini',
  courgettes: 'zucchini',
});

const DEFAULT_SUGGESTIONS = Object.freeze([
  'Eggs',
  'Rice',
  'Pasta',
  'Tomatoes',
  'Spinach',
  'Onion',
  'Garlic',
  'Potatoes',
  'Cheese',
  'Chicken',
  'Chickpeas',
  'Bell peppers',
]);

const CATEGORY_BY_INGREDIENT = Object.freeze({
  apple: 'Produce',
  avocado: 'Produce',
  banana: 'Produce',
  basil: 'Produce',
  'bell pepper': 'Produce',
  broccoli: 'Produce',
  carrot: 'Produce',
  cilantro: 'Produce',
  cucumber: 'Produce',
  eggplant: 'Produce',
  fennel: 'Produce',
  garlic: 'Produce',
  ginger: 'Produce',
  'green onion': 'Produce',
  jalapeno: 'Produce',
  lemon: 'Produce',
  lime: 'Produce',
  mushroom: 'Produce',
  onion: 'Produce',
  parsley: 'Produce',
  peas: 'Produce',
  potato: 'Produce',
  'red onion': 'Produce',
  rosemary: 'Produce',
  spinach: 'Produce',
  'sweet potato': 'Produce',
  thyme: 'Produce',
  tomato: 'Produce',
  zucchini: 'Produce',

  butter: 'Dairy and eggs',
  cheddar: 'Dairy and eggs',
  cheese: 'Dairy and eggs',
  cream: 'Dairy and eggs',
  'cream cheese': 'Dairy and eggs',
  egg: 'Dairy and eggs',
  feta: 'Dairy and eggs',
  milk: 'Dairy and eggs',
  mozzarella: 'Dairy and eggs',
  paneer: 'Dairy and eggs',
  parmesan: 'Dairy and eggs',
  ricotta: 'Dairy and eggs',
  yogurt: 'Dairy and eggs',

  'arborio rice': 'Grains and bakery',
  bread: 'Grains and bakery',
  couscous: 'Grains and bakery',
  flour: 'Grains and bakery',
  noodles: 'Grains and bakery',
  oats: 'Grains and bakery',
  pasta: 'Grains and bakery',
  pita: 'Grains and bakery',
  quinoa: 'Grains and bakery',
  rice: 'Grains and bakery',
  tortilla: 'Grains and bakery',

  'black bean': 'Proteins',
  'cannellini bean': 'Proteins',
  cashew: 'Proteins',
  chicken: 'Proteins',
  chickpea: 'Proteins',
  'kidney bean': 'Proteins',
  lentil: 'Proteins',
  peanut: 'Proteins',
  salmon: 'Proteins',
  shrimp: 'Proteins',
  tofu: 'Proteins',
  tuna: 'Proteins',

  broth: 'Pantry',
  'canned tomatoes': 'Pantry',
  'chili flakes': 'Pantry',
  'chili powder': 'Pantry',
  cinnamon: 'Pantry',
  'coconut milk': 'Pantry',
  corn: 'Pantry',
  cumin: 'Pantry',
  'curry powder': 'Pantry',
  'garam masala': 'Pantry',
  honey: 'Pantry',
  hummus: 'Pantry',
  'maple syrup': 'Pantry',
  mayonnaise: 'Pantry',
  mustard: 'Pantry',
  'olive oil': 'Pantry',
  oregano: 'Pantry',
  paprika: 'Pantry',
  'peanut butter': 'Pantry',
  pesto: 'Pantry',
  'sesame oil': 'Pantry',
  'sesame seeds': 'Pantry',
  'soy sauce': 'Pantry',
  sugar: 'Pantry',
  tahini: 'Pantry',
  'tomato paste': 'Pantry',
  'tomato sauce': 'Pantry',
  turmeric: 'Pantry',
  vinegar: 'Pantry',
});

/**
 * Clean whitespace and lowercase an ingredient string.
 * @param {string} raw
 * @returns {string}
 */
function cleanIngredientText(raw) {
  return String(raw).trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Normalize an ingredient string to its canonical form via explicit alias lookup.
 * @param {string} raw
 * @returns {string}
 */
function normalizeIngredient(raw) {
  const cleaned = cleanIngredientText(raw);
  if (!cleaned) return '';
  return INGREDIENT_ALIASES[cleaned] || cleaned;
}

/**
 * Normalize and deduplicate a list of raw ingredient strings, preserving first-seen order.
 * @param {string[]} list
 * @returns {string[]}
 */
function normalizeIngredientsList(list) {
  const seen = new Set();
  const normalized = [];
  for (const item of list) {
    const canonical = normalizeIngredient(item);
    if (canonical && !seen.has(canonical)) {
      seen.add(canonical);
      normalized.push(canonical);
    }
  }
  return normalized;
}

/**
 * Categorize a canonical ingredient into a grocery aisle group.
 * @param {string} rawOrCanonical
 * @returns {string}
 */
function categorizeIngredient(rawOrCanonical) {
  const canonical = normalizeIngredient(rawOrCanonical);
  return CATEGORY_BY_INGREDIENT[canonical] || 'Other';
}

/**
 * Build a sorted vocabulary list from the recipe dataset for autocomplete.
 * @param {Array<object>} recipes
 * @returns {string[]}
 */
function extractIngredientVocabulary(recipes) {
  const vocab = new Set();
  for (const recipe of recipes) {
    for (const ing of recipe.ingredients || []) {
      const canonical = normalizeIngredient(ing.name);
      if (canonical) {
        vocab.add(canonical);
      }
    }
  }
  return Array.from(vocab).sort((a, b) => a.localeCompare(b));
}

module.exports = {
  CATEGORY_BY_INGREDIENT,
  DEFAULT_SUGGESTIONS,
  INGREDIENT_ALIASES,
  categorizeIngredient,
  cleanIngredientText,
  extractIngredientVocabulary,
  normalizeIngredient,
  normalizeIngredientsList,
};
