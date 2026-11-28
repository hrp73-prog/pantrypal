'use strict';

const express = require('express');
const fs = require('fs');
const path = require('path');

const {
  CATEGORY_BY_INGREDIENT,
  DEFAULT_SUGGESTIONS,
  INGREDIENT_ALIASES,
  extractIngredientVocabulary,
  normalizeIngredient,
} = require('./lib/ingredients');
const { formatRecipeDetail, matchRecipes } = require('./lib/matching');
const { MAX_BODY_BYTES, validateMatchRequest } = require('./lib/validation');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');
const RECIPES_PATH = path.join(__dirname, 'data', 'recipes.json');

const recipes = JSON.parse(fs.readFileSync(RECIPES_PATH, 'utf8'));
const recipesById = new Map(recipes.map((recipe) => [recipe.id, recipe]));
const ingredientVocabulary = extractIngredientVocabulary(recipes);

app.disable('x-powered-by');

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  next();
});

// Serve static assets locally; Vercel CDN serves public/ directly in production.
app.use(express.static(PUBLIC_DIR));

app.get('/api/health', (req, res) => {
  res.status(200).json({
    ok: true,
    service: 'pantrypal',
    author: 'hrp73',
    recipeCount: recipes.length,
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/ingredients', (req, res) => {
  res.status(200).json({
    suggestions: DEFAULT_SUGGESTIONS,
    vocabulary: ingredientVocabulary,
    aliases: INGREDIENT_ALIASES,
    categories: CATEGORY_BY_INGREDIENT,
  });
});

app.get('/api/recipes/:id', (req, res) => {
  const recipe = recipesById.get(req.params.id);
  if (!recipe) {
    return res.status(404).json({
      error: {
        code: 'RECIPE_NOT_FOUND',
        message: 'The requested recipe could not be found.',
      },
    });
  }

  let rawPantry = [];
  if (typeof req.query.ingredients === 'string' && req.query.ingredients.trim().length > 0) {
    rawPantry = req.query.ingredients
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
      .slice(0, 50)
      .map((item) => normalizeIngredient(item));
  }

  return res.status(200).json({
    recipe: formatRecipeDetail(recipe, rawPantry),
  });
});

app.post(
  '/api/recipes/match',
  (req, res, next) => {
    const contentType = req.headers['content-type'] || '';
    if (!contentType || !req.is('application/json')) {
      return res.status(415).json({
        error: {
          code: 'UNSUPPORTED_MEDIA_TYPE',
          message: 'Content-Type header must be application/json.',
        },
      });
    }
    return next();
  },
  express.json({ limit: MAX_BODY_BYTES, strict: true }),
  (req, res) => {
    const validation = validateMatchRequest(req.body);
    if (!validation.ok) {
      return res.status(validation.status).json({
        error: {
          code: validation.code,
          message: validation.message,
        },
      });
    }

    const result = matchRecipes(validation.ingredients, recipes);
    return res.status(200).json(result);
  }
);

app.use('/api', (req, res) => {
  res.status(404).json({
    error: {
      code: 'NOT_FOUND',
      message: 'The requested API endpoint does not exist.',
    },
  });
});

// Express JSON body-parser & unexpected error handler (never exposes stack traces).
app.use((err, req, res, next) => {
  if (err && err.type === 'entity.too.large') {
    return res.status(413).json({
      error: {
        code: 'PAYLOAD_TOO_LARGE',
        message: 'Request body exceeds the 16 KB size limit.',
      },
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      error: {
        code: 'MALFORMED_JSON',
        message: 'Request body contains malformed JSON.',
      },
    });
  }

  if (err && err.status && err.status < 500) {
    return res.status(err.status).json({
      error: {
        code: 'BAD_REQUEST',
        message: 'The request could not be processed.',
      },
    });
  }

  return res.status(500).json({
    error: {
      code: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected internal error occurred. Please try again.',
    },
  });
});

app.get('/{*splat}', (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, 'index.html'));
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`PantryPal listening on http://localhost:${PORT}`);
  });
}

module.exports = app;
