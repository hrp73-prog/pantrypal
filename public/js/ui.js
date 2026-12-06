'use strict';

const SVG_NS = 'http://www.w3.org/2000/svg';

/**
 * Create an inline SVG element from path descriptors without using unsafe innerHTML.
 * @param {number} size
 * @param {string[]} paths
 * @param {{ filled?: boolean, strokeWidth?: number, className?: string }} [options]
 * @returns {SVGSVGElement}
 */
export function createSvgIcon(size, paths, options = {}) {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('width', String(size));
  svg.setAttribute('height', String(size));
  svg.setAttribute('aria-hidden', 'true');
  if (options.className) {
    svg.setAttribute('class', options.className);
  }
  svg.setAttribute('fill', options.filled ? 'currentColor' : 'none');
  if (!options.filled) {
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(options.strokeWidth || 1.9));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
  }
  for (const d of paths) {
    const path = document.createElementNS(SVG_NS, 'path');
    path.setAttribute('d', d);
    svg.appendChild(path);
  }
  return svg;
}

export function createHeartIcon(isSaved) {
  return createSvgIcon(
    18,
    ['M12 20.5s-7-4.5-9-8.8A5.2 5.2 0 0 1 12 6.5a5.2 5.2 0 0 1 9 5.2c-2 4.3-9 8.8-9 8.8Z'],
    { filled: isSaved, strokeWidth: 1.9 }
  );
}

export function createCheckIcon(size = 15) {
  return createSvgIcon(size, ['M5 12.5 9.5 17 19 7.5'], { strokeWidth: 2.2 });
}

export function createPlusIcon(size = 15) {
  return createSvgIcon(size, ['M12 5v14M5 12h14'], { strokeWidth: 2.1 });
}

export function createAlertIcon(size = 18) {
  return createSvgIcon(
    size,
    ['M12 9v4m0 4h.01M10.3 3.9 2.6 17.3a2 2 0 0 0 1.7 3h15.4a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z'],
    { strokeWidth: 1.9 }
  );
}

export function createTrashIcon(size = 16) {
  return createSvgIcon(
    size,
    ['M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3'],
    { strokeWidth: 1.8 }
  );
}

/**
 * Render an SVG circular progress ring for recipe match percentage.
 * @param {number} percentage
 * @param {boolean} isExact
 * @returns {SVGSVGElement}
 */
export function createMatchRing(percentage, isExact) {
  const radius = 14;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, Number(percentage) || 0));
  const offset = circumference - (clamped / 100) * circumference;

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 36 36');
  svg.setAttribute('width', '34');
  svg.setAttribute('height', '34');
  svg.setAttribute('class', `match-ring ${isExact ? 'is-exact' : 'is-partial'}`);
  svg.setAttribute('aria-hidden', 'true');

  const track = document.createElementNS(SVG_NS, 'circle');
  track.setAttribute('cx', '18');
  track.setAttribute('cy', '18');
  track.setAttribute('r', String(radius));
  track.setAttribute('class', 'match-ring-track');

  const arc = document.createElementNS(SVG_NS, 'circle');
  arc.setAttribute('cx', '18');
  arc.setAttribute('cy', '18');
  arc.setAttribute('r', String(radius));
  arc.setAttribute('class', 'match-ring-arc');
  arc.setAttribute('stroke-dasharray', `${circumference.toFixed(2)}`);
  arc.setAttribute('stroke-dashoffset', `${offset.toFixed(2)}`);

  svg.append(track, arc);
  return svg;
}

/**
 * Create a resilient image frame with an honest botanical fallback when an image fails.
 * @param {string} src
 * @param {string} alt
 * @param {string} fallbackLabel
 * @param {string} [className]
 * @returns {HTMLElement}
 */
export function createRecipePhotoFrame(src, alt, fallbackLabel, className = 'recipe-media') {
  const wrap = document.createElement('div');
  wrap.className = className;

  const img = document.createElement('img');
  img.src = src;
  img.alt = alt || fallbackLabel;
  img.loading = 'lazy';
  img.decoding = 'async';

  img.addEventListener('error', () => {
    wrap.classList.add('is-fallback');
    img.remove();
    const fallbackBox = document.createElement('div');
    fallbackBox.className = 'media-fallback-inner';
    const icon = createSvgIcon(
      34,
      ['M4 12a8 8 0 0 0 16 0H4Z', 'M12 10c0-3.5 2.5-5.5 5-6-.4 2.8-2 5-5 6Z'],
      { strokeWidth: 1.6 }
    );
    const caption = document.createElement('span');
    caption.textContent = fallbackLabel || 'Photo unavailable';
    fallbackBox.append(icon, caption);
    wrap.appendChild(fallbackBox);
  });

  wrap.appendChild(img);
  return wrap;
}

/**
 * Format match badge text clearly and without color-only cues.
 * @param {object} recipe
 * @returns {string}
 */
export function formatMatchStatusText(recipe) {
  if (recipe.isExactMatch) {
    return `${recipe.matchPercentage}% — You have everything`;
  }
  const missingCount = Array.isArray(recipe.missingIngredients) ? recipe.missingIngredients.length : 0;
  if (missingCount === 1) {
    return `${recipe.matchPercentage}% — 1 ingredient missing`;
  }
  if (missingCount > 1 && recipe.matchPercentage >= 65) {
    return `${recipe.matchPercentage}% — ${missingCount} missing`;
  }
  return `${recipe.matchPercentage}% — Partial match (${missingCount} missing)`;
}

/**
 * Render loading skeleton cards while awaiting server response.
 * @param {HTMLElement} container
 * @param {number} [count]
 */
export function renderLoadingSkeletons(container, count = 6) {
  container.textContent = '';
  for (let i = 0; i < count; i += 1) {
    const skel = document.createElement('div');
    skel.className = 'recipe-card skeleton-card';
    skel.setAttribute('aria-hidden', 'true');

    const media = document.createElement('div');
    media.className = 'skeleton-block skeleton-media';

    const body = document.createElement('div');
    body.className = 'recipe-body';

    const line1 = document.createElement('div');
    line1.className = 'skeleton-block skeleton-pill';
    const line2 = document.createElement('div');
    line2.className = 'skeleton-block skeleton-title';
    const line3 = document.createElement('div');
    line3.className = 'skeleton-block skeleton-text';

    body.append(line1, line2, line3);
    skel.append(media, body);
    container.appendChild(skel);
  }
}

/**
 * Build a complete recipe card DOM element.
 * @param {object} recipe
 * @param {{
 *   isFavorite: boolean,
 *   allMissingInGrocery: boolean,
 *   showMatchMeta?: boolean,
 *   targetServings?: number | null,
 *   onToggleFavorite: (recipe: object, buttonEl: HTMLElement) => void,
 *   onOpenDetails: (recipe: object, triggerEl: HTMLElement) => void,
 *   onAddMissing: (recipe: object, servingsCount?: number) => void
 * }} handlers
 * @returns {HTMLElement}
 */
export function buildRecipeCard(recipe, handlers) {
  const card = document.createElement('article');
  card.className = 'recipe-card';
  card.dataset.recipeId = recipe.id;

  const media = createRecipePhotoFrame(recipe.imageUrl, recipe.imageAlt || recipe.name, recipe.name);

  if (Array.isArray(recipe.allergens) && recipe.allergens.length === 0) {
    const afPill = document.createElement('span');
    afPill.className = 'allergen-free-flag';
    afPill.textContent = 'Top-9 Allergen-Free';
    media.appendChild(afPill);
  }

  const favBtn = document.createElement('button');
  favBtn.type = 'button';
  favBtn.className = `fav-btn ${handlers.isFavorite ? 'is-saved' : ''}`;
  favBtn.setAttribute('aria-pressed', String(handlers.isFavorite));
  favBtn.setAttribute(
    'aria-label',
    handlers.isFavorite ? `Remove ${recipe.name} from favorites` : `Save ${recipe.name} to favorites`
  );
  favBtn.appendChild(createHeartIcon(handlers.isFavorite));
  favBtn.addEventListener('click', (event) => {
    event.stopPropagation();
    handlers.onToggleFavorite(recipe, favBtn);
  });
  media.appendChild(favBtn);

  const body = document.createElement('div');
  body.className = 'recipe-body';

  if (handlers.showMatchMeta !== false) {
    const matchRow = document.createElement('div');
    matchRow.className = `match-badge ${recipe.isExactMatch ? 'is-exact' : 'is-partial'}`;
    matchRow.appendChild(createMatchRing(recipe.matchPercentage, recipe.isExactMatch));

    const matchText = document.createElement('span');
    matchText.textContent = formatMatchStatusText(recipe);
    matchRow.appendChild(matchText);
    body.appendChild(matchRow);
  }

  const title = document.createElement('h3');
  title.className = 'recipe-title';
  title.textContent = recipe.name;

  const effectiveServings =
    Number.isInteger(handlers.targetServings) && handlers.targetServings >= 1
      ? handlers.targetServings
      : recipe.servings;
  const servingsLabel =
    effectiveServings !== recipe.servings
      ? `${effectiveServings} servings (scaled from ${recipe.servings})`
      : recipe.servings === 1
        ? '1 serving'
        : `${recipe.servings} servings`;

  const stepCount = Array.isArray(recipe.instructions) ? recipe.instructions.length : 0;
  const meta = document.createElement('p');
  meta.className = 'recipe-meta';
  meta.textContent = `${recipe.cuisine} · ${recipe.mealType} · ${recipe.totalTimeMinutes} min · ${servingsLabel} · ${stepCount} steps`;

  const desc = document.createElement('p');
  desc.className = 'recipe-desc';
  desc.textContent = recipe.description;

  const missingLine = document.createElement('p');
  missingLine.className = `recipe-missing ${recipe.isExactMatch ? 'is-ready' : ''}`;
  if (handlers.showMatchMeta === false) {
    const reqCount = Array.isArray(recipe.requiredIngredients) ? recipe.requiredIngredients.length : 0;
    const allergenNote =
      Array.isArray(recipe.allergens) && recipe.allergens.length > 0
        ? `Contains: ${recipe.allergens.join(', ')}`
        : 'Allergen-Free (Top 9)';
    missingLine.className = `recipe-missing ${recipe.allergens?.length === 0 ? 'is-ready' : ''}`;
    missingLine.textContent = `${reqCount} key ingredients · ${allergenNote}`;
  } else if (recipe.isExactMatch) {
    missingLine.appendChild(createCheckIcon(14));
    const span = document.createElement('span');
    span.textContent = 'All required ingredients are in your pantry.';
    missingLine.appendChild(span);
  } else {
    const preview = recipe.missingIngredients.slice(0, 3).join(', ');
    const more = recipe.missingIngredients.length > 3 ? ` +${recipe.missingIngredients.length - 3} more` : '';
    missingLine.textContent = `Missing: ${preview}${more}`;
  }

  const actions = document.createElement('div');
  actions.className = 'card-actions';

  const detailsBtn = document.createElement('button');
  detailsBtn.type = 'button';
  detailsBtn.className = 'btn btn-secondary btn-card';
  detailsBtn.textContent = 'View Recipe';
  detailsBtn.addEventListener('click', () => handlers.onOpenDetails(recipe, detailsBtn));

  const addMissingBtn = document.createElement('button');
  addMissingBtn.type = 'button';
  addMissingBtn.className = 'btn btn-primary btn-card';
  if (handlers.showMatchMeta === false) {
    addMissingBtn.textContent = '+ Add Ingredients';
    addMissingBtn.addEventListener('click', () =>
      handlers.onAddMissing(recipe, effectiveServings, true)
    );
  } else if (recipe.missingIngredients.length === 0) {
    addMissingBtn.textContent = 'Ready to Cook';
    addMissingBtn.disabled = true;
  } else if (handlers.allMissingInGrocery) {
    addMissingBtn.textContent = 'In Grocery List';
    addMissingBtn.disabled = true;
  } else {
    addMissingBtn.appendChild(createPlusIcon(14));
    const labelSpan = document.createElement('span');
    labelSpan.textContent = 'Add Missing';
    addMissingBtn.appendChild(labelSpan);
    addMissingBtn.addEventListener('click', () => handlers.onAddMissing(recipe, effectiveServings, false));
  }

  actions.append(detailsBtn, addMissingBtn);
  body.append(title, meta, desc, missingLine, actions);
  card.append(media, body);
  return card;
}
