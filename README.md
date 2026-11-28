# PantryPal — Smart Recipe & Grocery Planner

**Course:** SDET101 Final Project  
**Developer:** `hrp73`  
**Live Production URL:** <https://pantrypal-hrp73.vercel.app/>  
**Public GitHub Repository:** <https://github.com/hrp73-prog/pantrypal>

PantryPal helps college students, families, and everyday home cooks answer one practical question: **What can I cook right now with the ingredients I already have?** Enter pantry staples, match against a curated server-side recipe catalog, view step-by-step cooking instructions, and build a deduplicated, categorized grocery checklist that persists across visits in the browser.

---

## Key Features

- **Ingredient Input & Canonical Matching (`POST /api/recipes/match`):**
  - Type single or comma-separated ingredients, pick quick staples, or use keyboard-accessible autocomplete (`#ingredient-listbox`).
  - Automatic lowercase/whitespace normalization, alias resolution (e.g., `tomatoes` / `roma tomato` -> `tomato`, `garbanzo beans` -> `chickpea`, `scallions` -> `green onion`), and duplicate removal.
  - Ranked server results showing match percentage rings, exact matches (`100% — You have everything`), partial matches, and missing required ingredients (optional garnishes never penalize match scores).
- **Categorized Grocery List Generator:**
  - One-click **+ Add Missing** merges missing ingredients from any recipe into the persistent grocery list without creating duplicate entries, grouping items into *Produce*, *Dairy and eggs*, *Grains and bakery*, *Proteins*, *Pantry*, and *Other*.
  - Supports manual item entry with duplicate/blank validation, purchase checkoff progress tracking, **Clear purchased**, and confirmation-guarded **Clear list**.
- **Recipe Details Dialog & Responsive Mobile Sheet:**
  - Accessible modal (`#recipe-dialog`) with focus trapping, `Escape` dismissal, available vs. missing ingredient badges, cook/prep times, and checkable step-by-step cooking instructions.
- **Live Search, Dietary Filters, Sorting & Favorites:**
  - Search by recipe title; filter by meal type, cuisine, max prep/cook time, **Vegetarian**, **Vegan**, or **Exact matches only**; sort by best match, quickest time, or fewest missing items; save favorites synced dynamically against your current pantry.
- **Browser Storage Persistence (`localStorage`):**
  - Saves pantry ingredients, grocery checklist & purchase states, favorite recipe IDs, filter/sort preferences, and step checkoffs under versioned key `pantrypal:v1` (`public/js/storage.js`) with graceful corruption and quota recovery.

---

## Technology Stack

- **Frontend:** HTML5, CSS3 (custom design tokens, responsive desktop workspace + mobile bottom navigation), Vanilla ES Modules (`public/`) — zero frontend frameworks or bundlers
- **Backend:** Node.js (`>=20.0.0`), Express v5 (`server.js`), modular CommonJS helpers (`lib/`)
- **Data & Persistence:** Server-side read-only JSON catalog (`data/recipes.json`, `55` recipes) + client `window.localStorage` (`pantrypal:v1`)
- **Testing & CI:** Built-in `node:test` runner (`npm test`, `16` tests) + GitHub Actions (`.github/workflows/tests.yml`)
- **Hosting:** Single Vercel Hobby project (`pantrypal-hrp73`) serving `public/` static assets alongside the Express serverless function (`server.js`)

---

## Repository Structure

```text
pantrypal/
├── server.js               # Express v5 app, security headers, API routes & Vercel export
├── package.json            # Runtime dependencies (express) and npm scripts
├── .env.example            # Safe local PORT template
├── .github/workflows/      # GitHub Actions CI workflow (npm ci && npm test)
├── AGENTS.md               # Academic proposal summary & project rules
├── TESTING.md              # Automated + 30+ live deployed-site verification results
├── REFERENCES.md           # Third-party libraries, imagery, fonts, and web references
├── data/
│   └── recipes.json        # Curated 55-recipe server collection
├── lib/
│   ├── ingredients.js      # Canonical aliases, normalization, and grocery categorization
│   ├── matching.js         # Scoring, missing ingredient extraction, deterministic ranking
│   └── validation.js       # Authoritative server request body & limit checks
├── public/
│   ├── index.html          # Semantic SPA views (Discover, Pantry, Grocery, Favorites) + modals
│   ├── favicon.svg         # Brand SVG icon
│   ├── css/styles.css      # Editorial theme, responsive breakpoints (320px-1440px), motion
│   └── js/
│       ├── api.js          # Same-origin fetch wrappers & structured ApiError handling
│       ├── app.js          # UI state management, views, dialogs, filters, DOM updates
│       ├── storage.js      # Resilient localStorage persistence & schema sanitization
│       └── ui.js           # Safe DOM builders & inline SVG icon components
└── tests/                  # Automated unit and HTTP API integration tests (node:test)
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
npm test       # Run all 16 automated unit and API tests via node:test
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
  "recipeCount": 55,
  "timestamp": "2026-11-28T06:21:17.145Z"
}
```

### `GET /api/ingredients`

Returns curated starter `suggestions` (12 items), full sorted `vocabulary`, canonical `aliases` dictionary, and grocery `categories` map used by autocomplete and grocery grouping.

### `GET /api/recipes/:id?ingredients=pasta,garlic`

Returns full details for a single recipe (`{ "recipe": { ... } }`) scored against optional comma-separated `ingredients`. Returns HTTP `404` (`RECIPE_NOT_FOUND`) when unknown.

### `POST /api/recipes/match`

Matches entered pantry ingredients against the server dataset.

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
- [`TESTING.md`](TESTING.md) — Automated and live production test log (`T01–T35`)
- [`REFERENCES.md`](REFERENCES.md) — Libraries, typography, photography attribution, and technical documentation
- **Author:** `hrp73`
