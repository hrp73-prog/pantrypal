# REFERENCES.md — PantryPal Sources, Assets & Technical References

**Project:** PantryPal (`hrp73-prog/pantrypal`)  
**Developer:** `hrp73`  
**Production URL:** <https://pantrypal-hrp73.vercel.app/>

---

## 1. Software Libraries & Runtimes

- **Node.js** (`>=20.0.0`) & **Node.js Built-in Test Runner (`node:test`)** — Standard JavaScript runtime and zero-dependency automated test runner used for `tests/*.test.js`.  
  URL: <https://nodejs.org/api/test.html>
- **Express (`^5.1.0`, MIT License)** — Only runtime npm dependency used in `server.js` for API routing, JSON parsing limits, security headers, and local static asset hosting.  
  URL: <https://expressjs.com/>

---

## 2. Deployment & Hosting Documentation

- **Express on Vercel** — Official guidance for exporting a root-level `server.js` Express app and serving frontend assets from `public/` without manual routing overrides.  
  URL: <https://vercel.com/docs/frameworks/backend/express>
- **How to Ship an Express App on Vercel** — Vercel platform guide for production Express compatibility.  
  URL: <https://vercel.com/kb/guide/ship-a-express-app-on-vercel>
- **Vercel Git Integration & Deploying Git Repositories** — Documentation for automatic Hobby production deployments triggered on `main` pushes.  
  URL: <https://vercel.com/docs/git> | <https://vercel.com/docs/git/vercel-for-github>
- **GitHub Actions Documentation** — CI workflow setup in `.github/workflows/tests.yml` running `npm ci && npm test`.  
  URL: <https://docs.github.com/en/actions>

---

## 3. Recipe Photography & Typography Assets

- **TheMealDB Meal Photography** (`https://www.themealdb.com/`) — Static HTTPS dish photographs linked inside `data/recipes.json` and the hero banner (`public/index.html`) with per-recipe `imageCredit` attribution. Selected after stress-testing showed reliable CDN HTTP `200` delivery under concurrent recipe grid loading.  
  URL: <https://www.themealdb.com/>
- **Google Fonts (`Fraunces` and `Manrope`, SIL Open Font License 1.1)** — Serif display headings and humanist sans-serif UI typography loaded cleanly in `public/index.html`.  
  URL: <https://fonts.google.com/> | <https://developers.google.com/fonts/faq>

---

## 4. Web Platform, UI Design & Accessibility References

- **MDN Web Docs — `Window.localStorage`, `Fetch API`, `@media (prefers-reduced-motion)`** — Standard Web APIs powering `public/js/storage.js`, `public/js/api.js`, and motion accessibility in `public/css/styles.css`.  
  URL: <https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage> | <https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API> | <https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion>
- **W3C WAI-ARIA & WCAG 2.2** — Combobox (`role="combobox"`/`"listbox"`), modal dialog focus-trapping, live status regions (`aria-live`), non-color-only state cues, and contrast criteria.  
  URL: <https://www.w3.org/TR/WCAG22/>
- **Apple Human Interface Guidelines** — Touch target sizing (`>=44x44px` interactive controls), clear typographic hierarchy, safe-area inset handling, and restrained interface motion principles adapted into vanilla CSS and JavaScript.  
  URL: <https://developer.apple.com/design/human-interface-guidelines/>
