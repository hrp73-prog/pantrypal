'use strict';

/**
 * Top-9 major allergens tracked across recipes and exclusion rules.
 */
const ALLERGEN_LIST = Object.freeze([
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

const ALLERGEN_LABELS = Object.freeze({
  dairy: 'Dairy-Free',
  eggs: 'Egg-Free',
  gluten: 'Gluten-Free',
  peanuts: 'Peanut-Free',
  'tree-nuts': 'Tree-Nut-Free',
  soy: 'Soy-Free',
  fish: 'Fish-Free',
  shellfish: 'Shellfish-Free',
  sesame: 'Sesame-Free',
});

/**
 * Canonical ingredient to major allergen mapping.
 * Nuanced base ingredients (like tortilla vs corn tortilla or noodles vs rice noodles)
 * are verified via each recipe's explicit displayName and allergen metadata.
 */
const ALLERGEN_BY_INGREDIENT = Object.freeze({
  butter: ['dairy'],
  cheddar: ['dairy'],
  cheese: ['dairy'],
  cream: ['dairy'],
  'cream cheese': ['dairy'],
  feta: ['dairy'],
  ghee: ['dairy'],
  halloumi: ['dairy'],
  milk: ['dairy'],
  mozzarella: ['dairy'],
  paneer: ['dairy'],
  parmesan: ['dairy'],
  ricotta: ['dairy'],
  'sour cream': ['dairy'],
  yogurt: ['dairy'],

  egg: ['eggs'],
  mayonnaise: ['eggs'],

  baguette: ['gluten'],
  bread: ['gluten'],
  couscous: ['gluten'],
  flour: ['gluten'],
  naan: ['gluten'],
  pasta: ['gluten'],
  pita: ['gluten'],

  peanut: ['peanuts'],
  'peanut butter': ['peanuts'],

  almond: ['tree-nuts'],
  cashew: ['tree-nuts'],
  'coconut milk': ['tree-nuts'],
  pecan: ['tree-nuts'],
  pesto: ['tree-nuts', 'dairy'],
  walnut: ['tree-nuts'],

  'hoisin sauce': ['soy', 'gluten'],
  'soy sauce': ['soy', 'gluten'],
  tempeh: ['soy'],
  tofu: ['soy'],

  'fish sauce': ['fish'],
  salmon: ['fish'],
  tuna: ['fish'],
  'white fish': ['fish'],

  'oyster sauce': ['shellfish'],
  shrimp: ['shellfish'],

  hummus: ['sesame'],
  'sesame oil': ['sesame'],
  'sesame seeds': ['sesame'],
  tahini: ['sesame'],
});

/**
 * Explicit dictionary mapping common ingredient aliases, plurals, and regional
 * terms to canonical recipe ingredient names.
 */
const INGREDIENT_ALIASES = Object.freeze({
  'all purpose flour': 'flour',
  'all-purpose flour': 'flour',
  'plain flour': 'flour',
  'wheat flour': 'flour',
  'almond butter': 'almond',
  almonds: 'almond',
  apples: 'apple',
  'apple cider vinegar': 'vinegar',
  'red wine vinegar': 'vinegar',
  'sherry vinegar': 'vinegar',
  'white vinegar': 'vinegar',
  'rice vinegar': 'vinegar',
  apricots: 'apricot',
  'dried apricots': 'apricot',
  'asparagus tips': 'asparagus',
  avocados: 'avocado',
  bananas: 'banana',
  'basil leaves': 'basil',
  'fresh basil': 'basil',
  'bay leaves': 'bay leaf',
  'bean sprouts': 'bean sprouts',
  'mung bean sprouts': 'bean sprouts',
  'sirloin steak': 'beef',
  'ground beef': 'beef',
  'minced beef': 'beef',
  beetroots: 'beetroot',
  beets: 'beetroot',
  'bell peppers': 'bell pepper',
  'red bell pepper': 'bell pepper',
  'red bell peppers': 'bell pepper',
  'red pepper': 'bell pepper',
  'green bell pepper': 'bell pepper',
  'green bell peppers': 'bell pepper',
  'yellow bell pepper': 'bell pepper',
  capsicum: 'bell pepper',
  capsicums: 'bell pepper',
  'black beans': 'black bean',
  'canned black beans': 'black bean',
  olives: 'black olives',
  'kalamata olives': 'black olives',
  'sandwich bread': 'bread',
  'sourdough bread': 'bread',
  sourdough: 'bread',
  toast: 'bread',
  'broccoli florets': 'broccoli',
  'unsalted butter': 'butter',
  'salted butter': 'butter',
  'green cabbage': 'cabbage',
  'napa cabbage': 'cabbage',
  'cannellini beans': 'cannellini bean',
  'white beans': 'cannellini bean',
  'white bean': 'cannellini bean',
  'butter beans': 'cannellini bean',
  'cardamom pods': 'cardamom',
  carrots: 'carrot',
  cashews: 'cashew',
  'cashew nuts': 'cashew',
  'celery stalk': 'celery',
  'celery stalks': 'celery',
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
  'chilli powder': 'chili powder',
  'cayenne pepper': 'chili powder',
  'red chili flakes': 'chili flakes',
  'red pepper flakes': 'chili flakes',
  'crushed red pepper': 'chili flakes',
  chillies: 'jalapeno',
  'red chilli': 'jalapeno',
  'coriander leaves': 'cilantro',
  'fresh cilantro': 'cilantro',
  'fresh coriander': 'cilantro',
  'cinnamon stick': 'cinnamon',
  'ground cinnamon': 'cinnamon',
  'ground cloves': 'cloves',
  'coconut milk': 'coconut milk',
  'sweet corn': 'corn',
  'corn kernels': 'corn',
  'corn on the cob': 'corn',
  'ground coriander': 'coriander',
  'coriander seeds': 'coriander',
  cornflour: 'cornstarch',
  cucumbers: 'cucumber',
  'cumin seeds': 'cumin',
  'ground cumin': 'cumin',
  'curry leaves': 'curry powder',
  'biryani masala': 'garam masala',
  'red curry paste': 'curry paste',
  'green curry paste': 'curry paste',
  'thai curry paste': 'curry paste',
  'madras paste': 'curry paste',
  eggs: 'egg',
  'large egg': 'egg',
  'large eggs': 'egg',
  aubergine: 'eggplant',
  eggplants: 'eggplant',
  aubergines: 'eggplant',
  'feta cheese': 'feta',
  'garlic clove': 'garlic',
  'garlic cloves': 'garlic',
  'minced garlic': 'garlic',
  'fresh ginger': 'ginger',
  'ginger root': 'ginger',
  'greek yogurt': 'yogurt',
  'plain yogurt': 'yogurt',
  'green beans': 'green bean',
  'green onions': 'green onion',
  scallion: 'green onion',
  scallions: 'green onion',
  'spring onion': 'green onion',
  'spring onions': 'green onion',
  'green peas': 'peas',
  'frozen peas': 'peas',
  'sweet peas': 'peas',
  jalapenos: 'jalapeno',
  'jalapeno pepper': 'jalapeno',
  'jalapeno peppers': 'jalapeno',
  'chopped kale': 'kale',
  'tuscan kale': 'kale',
  'kidney beans': 'kidney bean',
  rajma: 'kidney bean',
  'lamb stew meat': 'lamb',
  'lamb chops': 'lamb',
  leeks: 'leek',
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
  'oyster mushrooms': 'mushroom',
  'rice noodles': 'noodles',
  'ramen noodles': 'noodles',
  'egg noodles': 'noodles',
  'soba noodles': 'noodles',
  'udon noodles': 'noodles',
  udon: 'noodles',
  'rolled oats': 'oats',
  'old fashioned oats': 'oats',
  'extra virgin olive oil': 'olive oil',
  'extra-virgin olive oil': 'olive oil',
  onions: 'onion',
  'yellow onion': 'onion',
  'yellow onions': 'onion',
  'white onion': 'onion',
  shallot: 'onion',
  shallots: 'onion',
  'red onions': 'red onion',
  orange: 'orange',
  'orange juice': 'orange',
  'dried oregano': 'oregano',
  'paneer cheese': 'paneer',
  'smoked paprika': 'paprika',
  'sweet paprika': 'paprika',
  spaghetti: 'pasta',
  penne: 'pasta',
  fusilli: 'pasta',
  rigatoni: 'pasta',
  fettuccine: 'pasta',
  linguine: 'pasta',
  macaroni: 'pasta',
  pappardelle: 'pasta',
  'lasagna sheets': 'pasta',
  'peanut butter': 'peanut butter',
  peanuts: 'peanut',
  pecans: 'pecan',
  'pita bread': 'pita',
  'pita pockets': 'pita',
  'pork belly': 'pork',
  'pork chops': 'pork',
  potatoes: 'potato',
  'baby potatoes': 'potato',
  'russet potato': 'potato',
  'russet potatoes': 'potato',
  'yukon gold potato': 'potato',
  'yukon gold potatoes': 'potato',
  'parmesan cheese': 'parmesan',
  parmigiano: 'parmesan',
  prawns: 'shrimp',
  'king prawns': 'shrimp',
  pumpkin: 'squash',
  butternut: 'squash',
  'butternut squash': 'squash',
  'basmati rice': 'rice',
  'jasmine rice': 'rice',
  'white rice': 'rice',
  'cooked rice': 'rice',
  'arborio rice': 'arborio rice',
  'ricotta cheese': 'ricotta',
  'salmon fillet': 'salmon',
  'salmon fillets': 'salmon',
  'sesame oil': 'sesame oil',
  'sesame seeds': 'sesame seeds',
  'soy sauce': 'soy sauce',
  'dark soy sauce': 'soy sauce',
  'baby spinach': 'spinach',
  'fresh spinach': 'spinach',
  'spinach leaves': 'spinach',
  'sun dried tomatoes': 'sun-dried tomatoes',
  'sweet potatoes': 'sweet potato',
  'tamarind paste': 'tamarind',
  'tamarind pulp': 'tamarind',
  'firm tofu': 'tofu',
  'extra firm tofu': 'tofu',
  'silken tofu': 'tofu',
  tomatoes: 'tomato',
  'roma tomato': 'tomato',
  'roma tomatoes': 'tomato',
  'cherry tomatoes': 'tomato',
  'cherry tomato': 'tomato',
  'diced tomatoes': 'canned tomatoes',
  'crushed tomatoes': 'canned tomatoes',
  passata: 'tomato sauce',
  'tomato puree': 'tomato paste',
  'tomato sauce': 'tomato sauce',
  'tomato paste': 'tomato paste',
  tortillas: 'tortilla',
  'flour tortilla': 'tortilla',
  'flour tortillas': 'tortilla',
  'corn tortilla': 'tortilla',
  'corn tortillas': 'tortilla',
  'canned tuna': 'tuna',
  'fresh thyme': 'thyme',
  'vegetable broth': 'broth',
  'chicken broth': 'broth',
  'beef broth': 'broth',
  'vegetable stock': 'broth',
  'chicken stock': 'broth',
  'beef stock': 'broth',
  walnuts: 'walnut',
  cod: 'white fish',
  tilapia: 'white fish',
  mackerel: 'white fish',
  'sea bass': 'white fish',
  'brown sugar': 'sugar',
  'caster sugar': 'sugar',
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
  asparagus: 'Produce',
  avocado: 'Produce',
  banana: 'Produce',
  basil: 'Produce',
  'bean sprouts': 'Produce',
  beetroot: 'Produce',
  'bell pepper': 'Produce',
  broccoli: 'Produce',
  cabbage: 'Produce',
  carrot: 'Produce',
  celery: 'Produce',
  cilantro: 'Produce',
  cucumber: 'Produce',
  eggplant: 'Produce',
  fennel: 'Produce',
  garlic: 'Produce',
  ginger: 'Produce',
  'green bean': 'Produce',
  'green onion': 'Produce',
  jalapeno: 'Produce',
  kale: 'Produce',
  leek: 'Produce',
  lemon: 'Produce',
  lime: 'Produce',
  mint: 'Produce',
  mushroom: 'Produce',
  onion: 'Produce',
  orange: 'Produce',
  parsley: 'Produce',
  peas: 'Produce',
  potato: 'Produce',
  'red onion': 'Produce',
  rosemary: 'Produce',
  spinach: 'Produce',
  squash: 'Produce',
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
  ghee: 'Dairy and eggs',
  halloumi: 'Dairy and eggs',
  milk: 'Dairy and eggs',
  mozzarella: 'Dairy and eggs',
  paneer: 'Dairy and eggs',
  parmesan: 'Dairy and eggs',
  ricotta: 'Dairy and eggs',
  'sour cream': 'Dairy and eggs',
  yogurt: 'Dairy and eggs',

  'arborio rice': 'Grains and bakery',
  baguette: 'Grains and bakery',
  bread: 'Grains and bakery',
  cornstarch: 'Grains and bakery',
  couscous: 'Grains and bakery',
  flour: 'Grains and bakery',
  naan: 'Grains and bakery',
  noodles: 'Grains and bakery',
  oats: 'Grains and bakery',
  pasta: 'Grains and bakery',
  pita: 'Grains and bakery',
  quinoa: 'Grains and bakery',
  rice: 'Grains and bakery',
  tortilla: 'Grains and bakery',
  yeast: 'Grains and bakery',

  almond: 'Proteins',
  bacon: 'Proteins',
  beef: 'Proteins',
  'black bean': 'Proteins',
  'cannellini bean': 'Proteins',
  cashew: 'Proteins',
  chicken: 'Proteins',
  chickpea: 'Proteins',
  chorizo: 'Proteins',
  'kidney bean': 'Proteins',
  lamb: 'Proteins',
  lentil: 'Proteins',
  peanut: 'Proteins',
  pecan: 'Proteins',
  pork: 'Proteins',
  salmon: 'Proteins',
  shrimp: 'Proteins',
  tempeh: 'Proteins',
  tofu: 'Proteins',
  tuna: 'Proteins',
  walnut: 'Proteins',
  'white fish': 'Proteins',

  apricot: 'Pantry',
  'bay leaf': 'Pantry',
  'black olives': 'Pantry',
  broth: 'Pantry',
  'canned tomatoes': 'Pantry',
  cardamom: 'Pantry',
  'chili flakes': 'Pantry',
  'chili powder': 'Pantry',
  cinnamon: 'Pantry',
  cloves: 'Pantry',
  cocoa: 'Pantry',
  'coconut milk': 'Pantry',
  coriander: 'Pantry',
  corn: 'Pantry',
  cumin: 'Pantry',
  'curry paste': 'Pantry',
  'curry powder': 'Pantry',
  'fish sauce': 'Pantry',
  'garam masala': 'Pantry',
  'hoisin sauce': 'Pantry',
  honey: 'Pantry',
  hummus: 'Pantry',
  'maple syrup': 'Pantry',
  mayonnaise: 'Pantry',
  mustard: 'Pantry',
  'olive oil': 'Pantry',
  oregano: 'Pantry',
  'oyster sauce': 'Pantry',
  paprika: 'Pantry',
  'peanut butter': 'Pantry',
  pesto: 'Pantry',
  saffron: 'Pantry',
  'sesame oil': 'Pantry',
  'sesame seeds': 'Pantry',
  sugar: 'Pantry',
  'sun-dried tomatoes': 'Pantry',
  'soy sauce': 'Pantry',
  tahini: 'Pantry',
  tamarind: 'Pantry',
  'tomato paste': 'Pantry',
  'tomato sauce': 'Pantry',
  turmeric: 'Pantry',
  vinegar: 'Pantry',
  'white wine': 'Pantry',
});

/**
 * Culinary group expansions so broad rules like "Must Exclude: dairy" or
 * "Must Include: cheese" work intuitively across related ingredients.
 */
const INGREDIENT_RULE_GROUPS = Object.freeze({
  dairy: ['milk', 'butter', 'cream', 'cheese', 'cheddar', 'feta', 'mozzarella', 'parmesan', 'ricotta', 'paneer', 'yogurt', 'sour cream', 'cream cheese', 'ghee', 'halloumi'],
  cheese: ['cheese', 'cheddar', 'feta', 'mozzarella', 'parmesan', 'ricotta', 'paneer', 'cream cheese', 'halloumi'],
  eggs: ['egg', 'mayonnaise'],
  egg: ['egg', 'mayonnaise'],
  nuts: ['peanut', 'peanut butter', 'cashew', 'almond', 'walnut', 'pecan'],
  'tree nuts': ['cashew', 'almond', 'walnut', 'pecan', 'coconut milk'],
  'tree-nuts': ['cashew', 'almond', 'walnut', 'pecan', 'coconut milk'],
  peanuts: ['peanut', 'peanut butter'],
  peanut: ['peanut', 'peanut butter'],
  gluten: ['pasta', 'bread', 'flour', 'pita', 'couscous', 'baguette', 'naan', 'soy sauce', 'hoisin sauce'],
  meat: ['chicken', 'beef', 'pork', 'lamb', 'bacon', 'chorizo'],
  seafood: ['salmon', 'tuna', 'white fish', 'shrimp', 'fish sauce', 'oyster sauce'],
  fish: ['salmon', 'tuna', 'white fish', 'fish sauce'],
  shellfish: ['shrimp', 'oyster sauce'],
  soy: ['tofu', 'tempeh', 'soy sauce', 'hoisin sauce'],
  sesame: ['sesame oil', 'sesame seeds', 'tahini', 'hummus'],
  beans: ['black bean', 'cannellini bean', 'chickpea', 'kidney bean', 'lentil'],
});

const EXCLUSION_EXTRA_MATCHES = Object.freeze({
  tomato: ['tomato', 'canned tomatoes', 'tomato sauce', 'tomato paste', 'sun-dried tomatoes'],
  onion: ['onion', 'red onion', 'green onion'],
  pepper: ['bell pepper', 'jalapeno'],
  rice: ['rice', 'arborio rice'],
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
 * Compute or read canonical Top-9 allergen list for a recipe.
 * @param {object} recipe
 * @returns {string[]}
 */
function getRecipeAllergens(recipe) {
  if (Array.isArray(recipe?.allergens)) {
    return [...recipe.allergens].sort();
  }
  const found = new Set();
  for (const ing of recipe?.ingredients || []) {
    const canonical = normalizeIngredient(ing.name);
    for (const allergen of ALLERGEN_BY_INGREDIENT[canonical] || []) {
      found.add(allergen);
    }
  }
  return Array.from(found).sort();
}

/**
 * Expand a Must Include or Must Exclude rule term into matching canonical ingredient names.
 * @param {string} rawTerm
 * @param {{ isExclusion?: boolean }} [options]
 * @returns {string[]}
 */
function expandRuleTerm(rawTerm, options = {}) {
  const rawLower = cleanIngredientText(rawTerm);
  if (!rawLower) return [];
  const canonical = normalizeIngredient(rawLower);

  if (INGREDIENT_RULE_GROUPS[rawLower]) {
    return INGREDIENT_RULE_GROUPS[rawLower];
  }
  if (INGREDIENT_RULE_GROUPS[canonical]) {
    return INGREDIENT_RULE_GROUPS[canonical];
  }
  if (options.isExclusion && EXCLUSION_EXTRA_MATCHES[canonical]) {
    return EXCLUSION_EXTRA_MATCHES[canonical];
  }
  return [canonical];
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
  ALLERGEN_BY_INGREDIENT,
  ALLERGEN_LABELS,
  ALLERGEN_LIST,
  CATEGORY_BY_INGREDIENT,
  DEFAULT_SUGGESTIONS,
  INGREDIENT_ALIASES,
  INGREDIENT_RULE_GROUPS,
  categorizeIngredient,
  cleanIngredientText,
  expandRuleTerm,
  extractIngredientVocabulary,
  getRecipeAllergens,
  normalizeIngredient,
  normalizeIngredientsList,
};
