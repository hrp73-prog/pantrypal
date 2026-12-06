# PantryPal — Smart Recipe & Grocery Planner

**Course:** SDET101 Final Project  
**Developer:** `hrp73`  
**Live Production URL:** <https://pantrypal-hrp73.vercel.app/>  
**Public GitHub Repository:** <https://github.com/hrp73-prog/pantrypal>

PantryPal helps college students, families, and everyday home cooks answer one practical question: **What can I cook right now with the ingredients I already have?** Enter pantry staples, match against a curated server-side recipe catalog, view step-by-step cooking instructions, and build a deduplicated, categorized grocery checklist that persists across visits in the browser.

---

## Key Features

- **Cycling Recipe Hero Showcase (`public/js/hero-init.js` & `public/js/app.js`):**
  - Cycles smoothly through all **`117` curated recipe photos** via a double-buffered crossfade carousel (`4.8s` cadence), starts on a randomized dish photo before first paint on every page refresh, pauses on hover or keyboard focus, and lets users jump straight into a dish by clicking its `#hero-dish-pill` badge.
- **Direct Recipe Search & Name Autocomplete (`GET /api/recipes`):**
  - Search directly by dish name (e.g., *Paneer Tikka Masala*, *Pad Thai*, *Margherita Pizza*) or browse the full **`117`-recipe** catalog even before entering pantry items, backed by instant keyboard-accessible recipe suggestions (`#recipe-listbox`).
- **Ingredient Input, Meal Rules & Canonical Matching (`POST /api/recipes/match`):**
  - Type single or comma-separated ingredients, pick quick staples, click **Try an example** (cycles non-repeating curated culinary mixes across clicks), or use autocomplete (`#ingredient-listbox`).
  - Set optional **Must Include** and **Must Exclude** rules (`ingredients`, dishes, or broad culinary groups such as `dairy`, `nuts`, `gluten`, `chicken`, `seafood`) with duplicate/conflict checking and `localStorage` persistence.
  - Filter instantly for **Top-9 Allergen-Free** (`32` verified recipes), **Dairy-Free**, **Gluten-Free**, **Nut-Free**, **Egg-Free**, and **Soy-Free** options, alongside **Vegetarian**, **Vegan**, and **Exact matches only**.
- **Interactive Serving Scaler ("Person/Servings Count"):**
  - Set target headcount right inside the search bar (`Person/Servings Count`: `Recipe default` or `1–12` people) or per recipe inside the recipe dialog (`-` / `+` stepper up to `16` servings), dynamically scaling quantities with readable cooking fractions (`public/js/servings.js`) and carrying scaled amounts to the Grocery List.
- **Categorized Grocery List Generator:**
  - One-click **+ Add Missing** (or **+ Add Ingredients** when browsing directly) merges items into the persistent grocery list without duplicates, grouping items into *Produce*, *Dairy and eggs*, *Grains and bakery*, *Proteins*, *Pantry*, and *Other*.
  - Supports manual item entry with duplicate/blank validation, purchase checkoff progress tracking, **Clear purchased**, and confirmation-guarded **Clear list**.
- **Complete Recipe Details Dialog & Responsive Mobile Sheet:**
  - Every recipe includes accurate **`5–7` step** non-abbreviated cooking instructions, allergen summaries, scaled ingredient breakdowns, focus trapping, `Escape` dismissal, and checkable steps.
- **Dark Mode & Top-Right Theme Toggle:**
  - Toggle between warm editorial **Light** and charcoal-forest **Dark** themes from the persistent top-right header control (`#theme-toggle-btn`), backed by system preference detection (`prefers-color-scheme`), pre-paint initialization (`public/js/theme-init.js`), and `localStorage` persistence.
- **Browser Storage Persistence (`localStorage`):**
  - Saves theme preference, pantry ingredients, Must Include / Must Exclude rules, allergen exclusions, serving count, grocery checklist, favorite recipe IDs, filters, and step checkoffs under versioned key `pantrypal:v1` (`public/js/storage.js`) with corruption and quota recovery.

---

## Technology Stack

- **Frontend:** HTML5, CSS3 (custom design tokens, responsive desktop workspace + mobile bottom navigation), Vanilla ES Modules (`public/`) — zero frontend frameworks or bundlers
- **Backend:** Node.js (`>=20.0.0`), Express v5 (`server.js`), modular CommonJS helpers (`lib/`)
- **Data & Persistence:** Server-side read-only JSON catalogs (`data/recipes.json`, `data/recipes-world.json`, `data/recipes-allergen-free.json` — `117` total recipes) + client `window.localStorage` (`pantrypal:v1`)
- **Testing & CI:** Built-in `node:test` runner (`npm test`, `23` tests) + GitHub Actions (`.github/workflows/tests.yml`)
- **Hosting:** Single Vercel Hobby project (`pantrypal-hrp73`) serving `public/` static assets alongside the Express serverless function (`server.js`)

---

## Repository Structure

```text
pantrypal/
├── server.js                        # Express v5 app, security headers, API routes & Vercel export
├── package.json                     # Runtime dependencies (express) and npm scripts
├── .env.example                     # Safe local PORT template
├── .github/workflows/               # GitHub Actions CI workflow (npm ci && npm test)
├── AGENTS.md                        # Academic proposal summary & project rules
├── TESTING.md                       # Automated + live deployed-site verification log
├── REFERENCES.md                    # Third-party libraries, imagery, fonts, and web references
├── data/
│   ├── recipes.json                 # Core 55 curated server recipes (5-7 steps, allergen tags)
│   ├── recipes-world.json           # 42 additional world recipes (including Paneer Tikka Masala)
│   └── recipes-allergen-free.json   # 20 additional dedicated Top-9 Allergen-Free recipes
├── lib/
│   ├── ingredients.js               # Aliases, normalization, allergen map & rule group expansions
│   ├── matching.js                  # Scoring, rule filters, direct catalog browse & ranking
│   ├── recipes-loader.js            # Combines static JSON recipe catalogs from data/
│   └── validation.js                # Authoritative server request body & query checks
├── public/
│   ├── index.html                   # Semantic SPA views (Discover, Pantry, Grocery, Favorites) + modals
│   ├── favicon.svg                  # Brand SVG icon
│   ├── css/styles.css               # Editorial theme, responsive breakpoints (320px-1440px), motion
│   └── js/
│       ├── api.js                   # Same-origin fetch wrappers & structured ApiError handling
│       ├── app.js                   # UI state management, hero carousel, autocomplete, rules, mixes, servings
│       ├── hero-init.js             # Zero-flash randomized pre-paint hero photo selector
│       ├── servings.js              # Quantity parser & fraction-aware cooking scaler (1-16 servings)
│       ├── storage.js               # Resilient localStorage persistence & schema sanitization
│       ├── theme-init.js            # Zero-flash pre-paint Light/Dark theme loader
│       └── ui.js                    # Safe DOM builders & inline SVG icon components
└── tests/                           # Automated unit and HTTP API integration tests (node:test)
```

---

## Local Development & Running Tests

### Prerequisites

- **Node.js `>=20.0.0`** (tested cleanly on Node 20 and Node 22) and **npm**

### Setup & Commands

```bash
git clone https://github.com/hrp73-prog/pantrypal.git
cd pantrypal
npm install
npm start
```

Open **`http://localhost:3000`** in your browser.

Optional scripts:

```bash
npm run dev    # Start local server with Node --watch mode on server.js
npm test       # Run all 23 automated unit and API tests via node:test
```

Environment variables: see [`.env.example`](.env.example) (`PORT=3000` optional for local runs; no API keys or secrets required).

---

## API Reference

All API requests use same-origin relative URLs (e.g., `/api/recipes/match`) and return `application/json`.

### `GET /api/health`

Returns server readiness and active recipe catalog count.

```json
{
  "ok": true,
  "service": "pantrypal",
  "author": "hrp73",
  "recipeCount": 117,
  "timestamp": "2026-12-06T06:15:58.999Z"
}
```

### `GET /api/ingredients`

Returns curated starter `suggestions` (12 items), full sorted `vocabulary`, canonical `aliases` dictionary, grocery `categories` map, `allergens` labels, and lightweight sorted `recipeSummaries` metadata for instant client recipe-name autocomplete.

### `GET /api/recipes?q=&ingredients=&mustInclude=&mustExclude=&excludeAllergens=`

Searches or browses the full `117`-recipe catalog directly by dish name, cuisine, meal type, description, or ingredient, optionally scoring against pantry `ingredients` and enforcing `mustInclude`, `mustExclude`, and `excludeAllergens` filters.

### `GET /api/recipes/:id?ingredients=pasta,garlic`

Returns full details for a single recipe (`{ "recipe": { ... } }`) scored against optional comma-separated `ingredients`. Returns HTTP `404` (`RECIPE_NOT_FOUND`) when unknown.

### `POST /api/recipes/match`

Matches entered pantry ingredients against the server dataset while optionally applying `mustInclude`, `mustExclude`, and `excludeAllergens` rules.

- **Headers:** `Content-Type: application/json` (`415` returned otherwise)
- **Request Body Limits (`lib/validation.js`):**
  - Maximum payload size: `16 KB` (`413 PAYLOAD_TOO_LARGE` when exceeded)
  - Must be a JSON object with `ingredients` array containing `1–50` non-empty strings, each `<= 60` characters and free of control characters (`400` structured JSON error on violation)

Example Request:

```json
{
  "ingredients": ["Pasta", "Tomatoes", "Garlic", "Spinach"]
}
```

Example Response (`200 OK`):

```json
{
  "ingredients": ["pasta", "tomato", "garlic", "spinach"],
  "count": 42,
  "exactCount": 0,
  "recipes": [
    {
      "id": "creamy-spinach-pasta",
      "name": "Creamy Spinach Pasta",
      "matchPercentage": 60,
      "isExactMatch": false,
      "requiredIngredients": ["pasta", "spinach", "garlic", "cream", "parmesan"],
      "matchedIngredients": ["pasta", "spinach", "garlic"],
      "missingIngredients": ["cream", "parmesan"],
      "missingIngredientDetails": [
        { "name": "cream", "displayName": "Heavy cream", "quantity": "1/2", "unit": "cup", "category": "Dairy and eggs" },
        { "name": "parmesan", "displayName": "Parmesan cheese", "quantity": "1/3", "unit": "cup", "category": "Dairy and eggs" }
      ],
      "totalTimeMinutes": 20,
      "instructions": ["..."]
    }
  ]
}
```

---

## Matching Algorithm & Persistence Notes

- **Scoring (`lib/matching.js`):** Each recipe computes `matchPercentage = Math.round((matchedRequired / totalRequired) * 100)`. Recipes with `0` required-ingredient overlap are excluded. Results rank deterministically by: (1) highest `matchPercentage`, (2) fewest `missingIngredients`, (3) lowest `totalTimeMinutes`, (4) alphabetical `name`.
- **Storage Limitations:** Saved pantry items, grocery lists, favorites, filters, and step checkoffs live exclusively in browser `localStorage` under `pantrypal:v1`. Data persists across reloads and browser restarts on the same browser and origin (`https://pantrypal-hrp73.vercel.app/`), does not sync across separate devices or incognito sessions, and never writes user state to the Vercel serverless filesystem.

---

## Documentation & Credits

- [`AGENTS.md`](AGENTS.md) — Proposal scope, architecture rules, and engineering guidelines
- [`TESTING.md`](TESTING.md) — Automated and live production test log (`T01–T44`)
- [`REFERENCES.md`](REFERENCES.md) — Libraries, typography, photography attribution, and technical documentation
- **Author:** `hrp73`
