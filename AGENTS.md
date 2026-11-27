# AGENTS.md — PantryPal (SDET101 Final Project)

## Project Identity

- **Application:** PantryPal — Smart Recipe & Grocery Planner
- **Project Member:** `hrp73` (solo project scope inferred from the single advanced feature in the approved proposal; confirm group size if applicable)
- **Course:** SDET101 Web Application Final Project

## Academic Proposal Summary

### 1. Application Name and Description

**PantryPal – Smart Recipe & Grocery Planner** is a web application that helps users discover recipes based on ingredients they already have at home and creates grocery lists for any missing ingredients.

### 2. Intended Users

PantryPal is designed for college students, families, and anyone who cooks at home. Currently, users search recipe websites for meal ideas and manually create grocery lists. PantryPal simplifies this process by combining recipe recommendations and grocery planning in one application.

### 3. Main User Flow

1. Users enter the ingredients they currently have at home.
2. The application sends the ingredient list to the server.
3. The server finds matching recipes and identifies any missing ingredients.
4. Users select a recipe to view its ingredients and cooking instructions.
5. Users add missing ingredients to a grocery list and save it for later.

### 4. Server Routes

- **`POST /api/recipes/match`**
  - **Receives:** A list of ingredients entered by the user (`{ "ingredients": [...] }`).
  - **Returns:** Matching recipes, ingredient match percentages, cooking instructions, and missing ingredients.
  - **Validation:** Rejects empty, oversized, or incorrectly formatted inputs and returns an error message displayed on the website.
- Additional supporting read routes (if added, e.g., health check or single-recipe lookup for saved favorites) must be documented in `README.md` and covered by automated and deployed-site tests.

### 5. Minimum Working Version

An interactive interface where users enter ingredients and receive matching recipes from a predefined recipe collection, deployed on Vercel through GitHub and usable across desktop and mobile screen sizes.

### 6. Additional Features (Priority Order)

1. **Grocery List Generator:** Automatically lists missing ingredients for selected recipes, supports manual item management, prevents duplicates, and tracks purchased state.
2. **Recipe Details:** Displays full ingredients with quantities, available vs. missing status, cooking steps, and preparation/cooking times.
3. **Search and Filters:** Filters and sorts recipes by meal type, cuisine, dietary tags, prep time, exact match status, and search query.
4. **Favorite Recipes:** Allows users to save and revisit preferred recipes.

### 7. Formal Advanced Feature

- **Browser Storage (`localStorage`):** Saves users' pantry ingredients, grocery lists, purchased states, favorite recipe IDs, and view preferences under a versioned key (`pantrypal:v1`) and automatically restores them when the website is reopened in the same browser/origin, without requiring user accounts or a database.

### 8. Functional Screen Layout (From Proposal Sketch)

- **Desktop layout:** Top navigation bar with the PantryPal brand mark and primary sections (Discover, My Pantry, Grocery List, Favorites); compact editorial hero banner introducing the app; "My Ingredients" input section with removable ingredient chips, autocomplete/suggestions, and a primary "Find Recipes" action; "Matching Recipes" grid with match percentage indicators, favorite toggles, recipe metadata, "View Recipe" and "+ Add Missing Ingredients" buttons, plus search/filter controls; contextual "Grocery List" panel showing missing and manual items as checkable rows.
- **Mobile layout:** Compact top header, stacked hero and ingredient entry, single-column matching recipe cards, full-height recipe detail sheet/dialog, and a bottom navigation bar (`Discover`, `Pantry`, `Grocery`, `Favorites`) keeping primary navigation within thumb reach.

### 9. Main Technical Risk and Fallback Plan

Accurately matching user-entered ingredients against recipes—especially when only a few ingredients are available—is the primary technical challenge. PantryPal addresses this with a predefined server-side recipe collection using standardized canonical ingredient names and an explicit alias dictionary. When no 100% exact matches exist, the server returns ranked partial matches with missing ingredients clearly identified.

---

## Mandatory Course & Engineering Rules

1. **Server entry point:** `server.js` in the repository root using Node.js and Express.
2. **Static frontend location:** All frontend files live in `public/`. Never rely solely on Express static middleware in production—Vercel serves `public/` via CDN while Express handles `/api/*` routes (and serves `public/` locally).
3. **Frontend stack:** Plain HTML5, CSS3, and vanilla JavaScript only. No React, Next.js, Vue, Angular, Svelte, Astro, Tailwind CSS, Bootstrap, jQuery, TypeScript, or frontend build bundlers.
4. **Secrets and environment variables:** Any keys, tokens, or passwords must be read from environment variables and never hardcoded in source files. `.env` must never be committed (`.gitignore` excludes it).
5. **Commit workflow:** Each completed development task ends with a Git commit and push to the public GitHub repository.
6. **Mandatory build sequence:**
   - Phase 1: Initial deployment (GitHub + Vercel Hobby, public URL verified).
   - Phase 2: Server route (`POST /api/recipes/match`), validation, frontend `fetch` integration, visible error states, verified on deployed site.
   - Phase 3: Application features in proposal priority order, verified on deployed site.
   - Phase 4: Advanced feature (resilient `localStorage` persistence), verified after refresh and reopen on deployed site.
   - Phase 5: Design polish, food photography, motion, and accessibility QA.
   - Phase 6–7: Live deployed testing (`TESTING.md`) and documentation (`README.md`, `REFERENCES.md`).
7. **Verification & comprehension:** All behavior must be manually verified on the live deployed Vercel URL. Every piece of code must remain clean, modular, and understandable to `hrp73`.

## Database Rule (Future Work Only — Do Not Implement Now)

This project intentionally uses server-side JSON (`data/recipes.json`) and browser `localStorage` instead of a database. If PostgreSQL or user accounts are ever added in future work with explicit approval:

- Provision PostgreSQL through the Vercel dashboard on a free tier.
- Read the connection string from `process.env.DATABASE_URL`.
- Use parameterized SQL queries exclusively.
- Hash passwords with `bcrypt` and store sessions in the database rather than server memory.

---

## Project-Specific Quality & Privacy Rules

- **Public Identity:** Use `hrp73` exclusively across all public source files, package metadata, HTML metadata, documentation, and commits. Never include personal names, local filesystem paths, credentials, or course PDFs in the repository.
- **Authoritative Server Validation:** Enforce request body size limits (`16 KB`), entry count limits (`50`), ingredient length limits (`60` chars), type checks, and safe JSON error handling on the Express server. Never expose stack traces.
- **Security & DOM Safety:** Render all user-supplied text and untrusted `localStorage` data via `textContent` / safe DOM APIs (never raw `innerHTML` with untrusted strings). No user file uploads; recipe photos are verified HTTPS URLs only.
- **Accessibility & Visual Craft:** Target WCAG 2.2 AA (`>= 4.5:1` normal text contrast, visible `:focus-visible` rings, keyboard-navigable dialogs/autocomplete, `aria-live` status/error announcements, non-color-only state cues, `>= 44×44px` mobile touch targets, `prefers-reduced-motion` support, and SVG icons instead of emoji UI chrome).
- **Minimal Dependencies:** Keep runtime dependencies limited to `express` (and Node's built-in `node:test` runner for tests).
