# TESTING.md — PantryPal Live Deployed & Automated Verification

**Application:** PantryPal — Smart Recipe & Grocery Planner  
**Developer Identity:** `hrp73`  
**Production URL:** <https://pantrypal-hrp73.vercel.app/>  
**GitHub Repository:** <https://github.com/hrp73-prog/pantrypal>  
**Latest App Commit Verified Before Docs Push:** `19ad5bd82972c5cc8cd4c7cc47513455ce2ffb4d` (`dpl_5qnBGErGXw7zi8XVgJCBPdx9ZmRs` READY)  
**Execution Date:** `2026-12-06`

---

## 1. Automated Test Suite Summary (`npm test`)

Executed via Node's built-in test runner (`node --test tests/*.test.js`):

- **Total tests:** `23 / 23` passing (`0` failed, `0` skipped)
- **Dependency security check (`npm audit --omit=dev`):** `0` vulnerabilities (`express ^5.1.0`)
- **Static recipe asset availability check:** `118 / 118` HTTPS recipe & hero photo URLs returned `HTTP 200` concurrently (`117` catalog dishes + `1` hero banner photo)

| Test Suite File | Cases Covered | Latest Run Result |
|---|---|---|
| `tests/api.test.js` | `/api/health`, `/api/recipes/match` valid & invalid (empty/malformed/oversize/non-JSON -> `400`/`413`/`415`), `/api/recipes/:id` (`200`/`404`), `/api/ingredients` | Pass (`5 / 5`) |
| `tests/features.test.js` | `GET /api/recipes` search/allergen/rule filters, `recipeSummaries`/`allergens` catalog metadata, `POST /api/recipes/match` rule enforcement & bad allergen rejection, food-group matching, extended `storage.js` round-trip | Pass (`5 / 5`) |
| `tests/matching.test.js` | Whitespace/casing/alias/duplicate normalization, optional ingredient scoring exclusion, zero-overlap empty result, deterministic sort ranking | Pass (`4 / 4`) |
| `tests/recipes.test.js` | `90–150` unique recipes (`117`), `5+` non-abbreviated cooking steps per recipe, Top-9 `allergens` consistency (`32` allergen-free), Paneer Tikka Masala presence, HTTPS `imageUrl` uniqueness, category coverage | Pass (`1 / 1`) |
| `tests/servings.test.js` | Integer/decimal/mixed-fraction/range quantity parsing and fraction-friendly cooking serving scaling (`scaleQuantityText`) | Pass (`2 / 2`) |
| `tests/storage.test.js` | `pantrypal:v1` round-trip persistence, corrupt JSON recovery warning, non-object/array JSON recovery, `QuotaExceededError` handling, unavailable `localStorage` fallback, sanitization & dedupe | Pass (`1` comprehensive scenario group covering 6 behaviors) |
| `tests/validation.test.js` | Valid ingredients array, missing body / array body / missing property, empty array, blank/non-string/nested/control characters, max 50 items & max 60 chars | Pass (`5 / 5`) |

---

## 2. Live Deployed-Site Tests (`https://pantrypal-hrp73.vercel.app/`)

All live browser and HTTP checks below were executed directly against the unauthenticated production Vercel Hobby deployment without mocks.

| ID | Feature / Area | Steps Executed | Expected Result | Actual Observation (`2026-11-28`) | Status |
|---|---|---|---|---|---|
| **T01** | Public Production Access | Open `https://pantrypal-hrp73.vercel.app/` in unauthenticated browser + `GET /` | Loads app without login; HTTP `200`; static JS/CSS load | HTTP `200`; `<title>PantryPal...`, `55 curated server recipes`, `No account needed`, `0` console errors | **PASS** |
| **T02** | Valid Ingredient Match (`POST /api/recipes/match`) | Click **Try an example** / enter `pasta, tomatoes, garlic, spinach` and submit | Real `POST` request returns scored matching recipes | `POST /api/recipes/match` -> HTTP `200`; UI showed `42` matching recipes (`Creamy Spinach Pasta` `60%`, `Tomato Basil Penne` `60%`) | **PASS** |
| **T03** | Comma-Separated Entry & Autocomplete | Type `"tom"` in `#ingredient-input`; select option; enter `"chickpeas, garbanzo beans, egg"` | Dropdown lists matching terms; comma input splits cleanly | `#ingredient-listbox` displayed `tomato`, `tomato paste`, `tomato sauce`, `crushed tomatoes (matches canned tomatoes)`; comma submit parsed distinct chips | **PASS** |
| **T04** | Duplicate Canonical Collapse | Submit `["  Chickpeas ", "garbanzo beans", "TOMATOES", "roma tomato"]` via API & UI | Duplicate/alias entries collapse to unique canonical items | Server returned canonical `["chickpea", "tomato"]` (`25` matches); UI collapsed duplicates into single chips | **PASS** |
| **T05** | Singular/Alias Normalization | Submit plural/alias inputs (`tomatoes` -> `tomato`, `garbanzo beans` -> `chickpea`) | Matches recipes written with singular canonical ingredients | Canonical normalization matched `tomato` & `chickpea` recipes; `chip-alias-note` shown when typed name differs | **PASS** |
| **T06** | Empty Input API + UI Error Path | Confirm pantry clear, then click **Find Recipes** with empty pantry (`POST {ingredients:[]}`) | Server rejects with `400` and UI shows visible alert | `POST` -> `400` `EMPTY_INGREDIENTS`; UI displayed `#match-error`: `Server error (400): Please provide at least one ingredient before searching for recipes.` | **PASS** |
| **T07** | Blank / Whitespace Input Rejection | `POST /api/recipes/match` with `{"ingredients":["   "]}` | `400` JSON validation error (`BLANK_INGREDIENT`) | HTTP `400`, `{"error":{"code":"BLANK_INGREDIENT",...}}`, `x-content-type-options: nosniff` | **PASS** |
| **T08** | Wrong Body Types & Non-Strings | `POST /api/recipes/match` with `["pasta"]`, `{"items":["pasta"]}`, `{"ingredients":["pasta",42]}` | `400` JSON errors identifying schema/item defects | HTTP `400` `INVALID_REQUEST_BODY`, `MISSING_INGREDIENTS`, and `INVALID_INGREDIENT_ITEM` returned cleanly | **PASS** |
| **T09** | Malformed JSON Body Rejection | `POST /api/recipes/match` with raw body `"{bad json"` and `Content-Type: application/json` | `400` JSON error (`MALFORMED_JSON`), no HTML stack trace | HTTP `400`, `{"error":{"code":"MALFORMED_JSON","message":"Request body contains malformed JSON."}}` | **PASS** |
| **T10** | Payload Limits & Media Type Checks | `POST` with `61`-char string, `51` items, `>16 KB` body, and `text/plain` content-type | Server enforces `400`, `413`, and `415` limits | `61`-char -> `400 INGREDIENT_TOO_LONG`; `51` items -> `400 TOO_MANY_INGREDIENTS`; `>16 KB` -> `413 PAYLOAD_TOO_LARGE`; `text/plain` -> `415 UNSUPPORTED_MEDIA_TYPE` | **PASS** |
| **T11** | Exact 100% Match (`0` Missing) | Submit `pasta, tomato, garlic, basil, olive oil` via API & UI | `Tomato Basil Penne` reaches `100%` exact match with empty missing list | API returned `matchPercentage: 100, isExactMatch: true, missingIngredients: []`; UI displayed `100% — You have everything` | **PASS** |
| **T12** | Partial Match Subset Accuracy | Submit `pasta, tomato, garlic, broccoli, lemon` / `pasta, tomato, garlic, spinach` | Match badge shows accurate percentage and required missing items | `Creamy Spinach Pasta` showed `60% — Partial match (2 missing)` (`Missing: cream, parmesan`) | **PASS** |
| **T13** | Zero-Overlap Honest Empty State | Search `"dragonfruit_unknown_xyz"` via API & UI | `count: 0`, empty recipe list, recoverable empty-state CTA | API returned `200` `count: 0`; UI displayed `No matching recipes found` with `Try example pantry` button | **PASS** |
| **T14** | 4-of-5 (80%) Match Calculation | `POST /api/recipes/match` with `["pasta","tomato","garlic","basil"]` | `tomato-basil-pasta` computes `80%` (`1` missing: `olive oil`) | Observed `matchPercentage: 80, isExactMatch: false, missingIngredients: ["olive oil"]` | **PASS** |
| **T15** | Recipe Details Route & Modal | `GET /api/recipes/peanut-banana-oat-snack` (`200`), invalid ID (`404`), and click **View Recipe** in UI | `404` JSON on missing ID; UI dialog lists availability tags & steps | Valid ID returned `200`; missing ID returned `404 RECIPE_NOT_FOUND`; dialog showed `In pantry`/`Missing`/`Optional` tags & step checkboxes (`Escape` closed cleanly) | **PASS** |
| **T16** | Grocery List Generator (`+ Add Missing`) | Click `+ Add Missing` on `Creamy Spinach Pasta` | Missing required items (`Heavy cream`, `Parmesan cheese`) added | Both missing items added to Grocery rail (`#rail-grocery-items`) and categorized Grocery view | **PASS** |
| **T17** | Cross-Recipe Grocery Deduplication | Also click `+ Add Missing` on `Garlic Butter Fettuccine` (`parmesan`, `butter`) | Shared missing item `Parmesan cheese` merges without duplicate row | Rail stayed deduplicated at `3` items (`Heavy cream`, `Parmesan cheese`, `Unsalted butter`) with combined recipe source labels | **PASS** |
| **T18** | Manual Grocery Validation & Add | Submit blank string in `#rail-grocery-input`, then add `"avocado"` | Blank rejected with inline error; `"avocado"` added & categorized under Produce | Inline `#rail-grocery-error` shown on blank submit; `"avocado"` added under `PRODUCE` category | **PASS** |
| **T19** | Grocery Checkoff & Clear Purchased | Check item as purchased, verify remaining count, click **Clear purchased** | Strikethrough state, live counter update, purchased items cleared | Summary updated `3 remaining · 1 bought`; **Clear purchased** cleared bought row and disabled itself (`0 of 2 items purchased`) | **PASS** |
| **T20** | Page Reload Persistence (`pantrypal:v1`) | Reload page after entering pantry items, favorites, grocery items, and checked step | Restores saved pantry chips and auto-runs server match cleanly | After `page.reload()`, `My Pantry 4`, `Favorites 2`, grocery state, and `42` auto-matched recipes restored | **PASS** |
| **T21** | Cross-Session Origin Storage Persistence | Reopen production origin in subsequent browser run | Saved `localStorage` data (`pantrypal:v1`) retained without login | Reopened origin retained saved favorite state across browser restarts cleanly | **PASS** |
| **T22** | Favorites Save & Dynamic Pantry Sync | Toggle card heart button, switch to Favorites tab, alter pantry | Saved card appears with current pantry availability status | `Favorites` count updated live and rendered saved recipes against current pantry | **PASS** |
| **T23** | Search, Filters & Filter Reset | Toggle **Vegetarian** pill, filter by search, click **Reset filters** | Narrowed count updates cleanly; reset restores full matched set | Vegetarian filtered `42 -> 32`; Reset restored `42` results & default filter values | **PASS** |
| **T24** | Deterministic Sort Switching | Change `#sort-recipes` to `Quickest meals` | Shortest total cooking/prep recipes appear first | Fastest recipes sorted first (`Crisp Cucumber & Tomato Feta Salad` 8 min, `Garlic Tomato Olive Oil Bread` 10 min) | **PASS** |
| **T25** | Phone Discover View (`375x812` & `320x568`) | Resize Chromium to `375x812` and `320x568` across Discover view | No horizontal overflow; usable input, cards, and bottom nav tabs | Width matched viewport (`375px` / `320px`) with zero horizontal clipping; all CTAs full-width `>=44px` | **PASS** |
| **T26** | Phone Pantry Tab (`375x812`) | Open **Pantry** mobile tab, add `+ Onion`, remove via `×` | Mobile chip list and staple buttons work seamlessly | Added `Onion`, toast confirmed removal on tap `×`, count synced everywhere | **PASS** |
| **T27** | Phone Grocery Tab (`375x812`) | Open **Grocery** mobile tab, verify categories, toggle & clear purchased | Category headers (`PRODUCE`, `DAIRY AND EGGS`), attribution, and actions work | Clean vertical stacks, readable progress bar, centered toast above bottom tab bar | **PASS** |
| **T28** | Phone Favorites Tab (`375x812`) | Open **Favorites** mobile tab | Saved recipes display cleanly in single-column phone layout | Rendered saved recipes (`Tomato Basil Penne`, `Creamy Spinach Pasta`) without overflow | **PASS** |
| **T29** | Phone Recipe Detail Bottom Sheet (`375x812`) | Tap **View Recipe** on mobile and scroll through cooking steps | Opens bottom-sheet modal (`375px` wide), scrolls smoothly, closes via `44x44` `×` | Bottom sheet scrolled through Step 5 and closed cleanly via close button | **PASS** |
| **T30** | Desktop/Tablet Breakpoints & Dialog Keys | Inspect `1440x900`, `1024x768`, `768x1024`; open modal & press `Escape`; check centered toast | Single-line nav at `768px`, crisp filter grid, unobstructive toast | Retested after CSS polish (`5507cc3d`): tablet nav single-line (`752<=768`), 2-row filter bar aligned, toast bottom-center (`520..920px`) clear of grocery rail | **PASS** |
| **T34** | Vercel Auto-Redeploy on Push to `main` | Push updates to `hrp73-prog/pantrypal` (`main`) | Vercel automatically builds and marks production deployment `READY` for pushed commit SHA | Verified `dpl_5qnBGErGXw7zi8XVgJCBPdx9ZmRs` (`19ad5bd8`) -> `READY`; re-verified after docs commit | **PASS** |
| **T36** | Direct Recipe Search & Autocomplete | Type `"paneer"` in `#recipe-search-input`; select `"Paneer Tikka Masala"` in `#recipe-listbox`; test `GET /api/recipes?q=paneer` | Shows matching typeahead list from catalog; selecting loads dish card immediately | Desktop (`1440x900`) showed `"Paneer Tikka Masala"` & `"Matar Paneer & Spinach Skillet"`, selected card cleanly, `117 curated server recipes` & `Browse All (117)` live | **PASS** |
| **T37** | Must Include & Must Exclude Rules + Conflict Guard | Add `Must Include: garlic`, `Must Exclude: tomato`; try adding `"garlic"` to Must Exclude | Both rules apply to results (`4` dishes); conflicting rule triggers `#rules-error` | Observed `.chip-include` / `.chip-exclude` pills, updated matches (`[must include: garlic; excluding: tomato]`), conflict error shown cleanly; API rule query passed | **PASS** |
| **T38** | Expanded Catalog & Allergen-Free Options | Click **Top-9 Allergen-Free** (`#quick-allergen-free-btn`); test `GET /api/recipes?excludeAllergens=...` | Returns all Top-9 Allergen-Free dishes with explicit allergen badges | Returned all `32` Top-9 Allergen-Free dishes out of `117` catalog entries with zero allergens present | **PASS** |
| **T39** | Varied Random `"Try an example"` Mixes | Click `#try-example-btn` twice consecutively | Each click selects a different curated pantry mix instead of repeating the same items | First click loaded Street Taco Fiesta (`chicken`, `black bean`, `avocado`, `lime`, `onion`, `cilantro`); second click loaded Cozy Lentil & Tomato Stew (`lentil`, `tomato`, `carrot`, `onion`, `garlic`, `cumin`) | **PASS** |
| **T40** | Global & Per-Recipe Servings Scaler + Grocery Sync | Set `#target-servings-select` to `6 people`; open `Paneer Tikka Masala` modal and increment servings `4 -> 6 -> 8`; click **Add Missing** | Card metadata and modal ingredient quantities scale proportionally and carry over to Grocery List | Paneer scaled `300 g` (`4 servings`) -> `450 g` (`6 servings`) -> `600 g` (`8 servings`); Grocery List recorded `"Paneer cheese, cubed (450 g)"` across reloads | **PASS** |
| **T41** | Complete Non-Abbreviated Recipe Steps & Mobile Upgrade Layout (`375x812`) | Open `Paneer Tikka Masala` detail dialog and count steps; reload & resize to `375x812` | Every catalog dish contains full `5–7` instructions; phone layout keeps zero overflow | Verified `7` full cooking steps on `Paneer Tikka Masala`, `0` console errors, `0` failed requests, persisted state on reload, clean vertical stacking at `375px` width | **PASS** |

---

## 3. Defects Found & Fixed During Live Testing + Documented Resilience Verifications

### Issues Discovered & Retested During Development
1. **External Image Rate Limiting (Phase 3 -> Fixed & Verified):** Initial Wikimedia Commons thumbnail URLs suffered HTTP `429 Too Many Requests` under parallel browser card loads (`~70%` failure in burst probe). Migrated all `55` recipes and the hero image to curated static `https://www.themealdb.com/images/media/meals/*` URLs, re-verified `56 / 56 HTTP 200` concurrently and `0` broken image events across `42+` rendered cards in Chromium.
2. **Desktop Toast Overlapping Grocery Rail (Phase 4 -> Fixed in `180a3b7a` & Retested in `5507cc3d`):** Bottom-right toast positioning overlapped `.grocery-rail` inputs on `1440x900`. Moved `.toast-region` to centered bottom (`left: 50%; transform: translateX(-50%); pointer-events: none;`) and canceled overlapping timers cleanly; confirmed `x=520..920` clear of `#rail-grocery-input` (`x=1029..1247`).
3. **Tablet Nav Wrapping & Desktop Select Clipping (Phase 5 -> Fixed in `5507cc3d` & Retested):** Added `white-space: nowrap` and `@media (max-width: 960px)` compact tab spacing so `768x1024` header tabs remain on one row (`y=13, height=42`), and gave `#sort-recipes` dedicated row-2 width (`255.7px`) on desktop.
4. **Cook Time Consistency (`peanut-banana-oat-snack` -> Fixed in `a62c9190`):** Aligned description, `cookTimeMinutes: 10`, and baking instructions with the dish title `"Peanut Butter Oat Cookies"` and baked cookie photo.

### Resilience & Accessibility Verifications (`T31–T33, T35`)

- **T31 (`prefers-reduced-motion`):** Implemented in `public/css/styles.css` (`@media (prefers-reduced-motion: reduce)`) disabling keyframe/transition durations (`0.01ms !important`). *(Code verified; OS/browser reduced-motion toggle manual check available via Chrome DevTools Rendering panel.)*
- **T32 (Server / Network Error Recovery):** Verified end-to-end error handling path on HTTP `400` from `POST /api/recipes/match` in Chromium (`#match-error` displayed cleanly), and verified `ApiError` / network failure catch block in `public/js/api.js` and `public/js/app.js` clears loading state and preserves pantry chips for retry. *(Offline/throttled manual toggle available in DevTools Network panel.)*
- **T33 (Unavailable Recipe Image Fallback):** Verified `56 / 56` live images load HTTP `200`; fallback DOM handler (`img.addEventListener('error', ...)` in `public/js/ui.js` -> `.is-fallback` botanical frame) verified by code inspection.
- **T35 (Corrupted `localStorage` Recovery):** Verified automatically in `tests/storage.test.js` (`loadAppState` resets invalid JSON / non-object array payloads under `pantrypal:v1`, emits a non-crashing recovery warning wired to `#storage-warning`, and handles `QuotaExceededError` / disabled storage). Manual DevTools reproduction: run `localStorage.setItem('pantrypal:v1', '{broken')` in browser console and reload production URL to observe the dismissible warning banner without app crash.
