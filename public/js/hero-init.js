(function () {
  'use strict';

  var LAST_HERO_KEY = 'pantrypal:lastHero';
  var POOL_KEY = 'pantrypal:heroPool';

  var FALLBACK_SLIDES = [
    {
      name: 'Creamy Spinach Pasta',
      imageUrl: 'https://www.themealdb.com/images/media/meals/wspuvp1511303478.jpg',
      imageAlt: 'Spinach and creamy cheese pasta baked in tomato and garlic sauce',
    },
    {
      name: 'Tofu, Greens & Cashew Stir-Fry',
      imageUrl: 'https://www.themealdb.com/images/media/meals/minfsc1763766806.jpg',
      imageAlt: 'Tofu, crisp greens, and cashew stir-fry tossed in glossy ginger soy sauce',
    },
    {
      name: 'Street-Style Masala Bread Omelette',
      imageUrl: 'https://www.themealdb.com/images/media/meals/hqaejl1695738653.jpg',
      imageAlt: 'Spiced Indian bread masala omelette folded golden in a skillet',
    },
    {
      name: 'Smoky Tomato & Black Bean Soup',
      imageUrl: 'https://www.themealdb.com/images/media/meals/x0mreq1784577446.jpg',
      imageAlt: 'Warm bowl of black bean soup finished with fresh herbs',
    },
    {
      name: 'Tuscan White Bean & Spinach Soup',
      imageUrl: 'https://www.themealdb.com/images/media/meals/p5nzbk1782680889.jpg',
      imageAlt: 'Comforting white bean and herb soup served in a ceramic bowl',
    },
    {
      name: 'Skillet Potato & Onion Frittata',
      imageUrl: 'https://www.themealdb.com/images/media/meals/quuxsx1511476154.jpg',
      imageAlt: 'Thick wedge of golden potato and onion omelette frittata',
    },
    {
      name: 'Zesty Lime & White Fish Tacos',
      imageUrl: 'https://www.themealdb.com/images/media/meals/uvuyxu1503067369.jpg',
      imageAlt: 'Warm soft tortillas filled with spiced fish, tomato salsa, and fresh lime',
    },
    {
      name: 'Thai Green Coconut Chicken Curry',
      imageUrl: 'https://www.themealdb.com/images/media/meals/sstssx1487349585.jpg',
      imageAlt: 'Bowl of vibrant Thai Green Coconut Chicken Curry served beside fluffy white rice',
    },
    {
      name: 'Veggie & Shrimp Egg Foo Young',
      imageUrl: 'https://www.themealdb.com/images/media/meals/47y6ii1765658818.jpg',
      imageAlt: 'Golden puffy Shrimp Egg Foo Young patties served beside rich brown sauce and rice',
    },
    {
      name: 'Grilled Lemon Oregano Lamb Skewers',
      imageUrl: 'https://www.themealdb.com/images/media/meals/rjhf741585564676.jpg',
      imageAlt: 'Juicy grilled lemon herb lamb skewers nestled on warm flatbreads',
    },
    {
      name: 'Warm Moroccan Tahini Lentils',
      imageUrl: 'https://www.themealdb.com/images/media/meals/vpxyqt1511464175.jpg',
      imageAlt: 'Warm Moroccan Tahini Lentils tossed with carrots, lemon, and fresh parsley',
    },
    {
      name: 'Crispy Spiced Patatas Bravas',
      imageUrl: 'https://www.themealdb.com/images/media/meals/3m8yae1763257951.jpg',
      imageAlt: 'Platter of crisp Patatas Bravas smothered in vibrant spiced tomato paprika sauce and basil',
    },
  ];

  var imgEl = document.getElementById('hero-img-primary');
  var pillEl = document.getElementById('hero-dish-pill');
  if (!imgEl) return;

  var pool = FALLBACK_SLIDES;
  var lastUrl = '';

  try {
    if (window.sessionStorage) {
      lastUrl = window.sessionStorage.getItem(LAST_HERO_KEY) || '';
      var cachedRaw = window.sessionStorage.getItem(POOL_KEY);
      if (cachedRaw) {
        var parsedPool = JSON.parse(cachedRaw);
        if (Array.isArray(parsedPool) && parsedPool.length > 1) {
          pool = parsedPool;
        }
      }
    }
  } catch (err) {
    pool = FALLBACK_SLIDES;
  }

  var candidates = pool.filter(function (item) {
    return item && item.imageUrl && item.imageUrl !== lastUrl;
  });
  if (candidates.length === 0) {
    candidates = pool;
  }

  var chosen = candidates[Math.floor(Math.random() * candidates.length)];
  if (!chosen || !chosen.imageUrl) return;

  imgEl.src = chosen.imageUrl;
  imgEl.alt = chosen.imageAlt || chosen.name;

  if (pillEl && chosen.name) {
    pillEl.textContent = chosen.name;
    pillEl.dataset.recipeQuery = chosen.name;
    pillEl.setAttribute('aria-label', 'View featured recipe: ' + chosen.name);
    pillEl.hidden = false;
  }

  try {
    if (window.sessionStorage) {
      window.sessionStorage.setItem(LAST_HERO_KEY, chosen.imageUrl);
    }
  } catch (err) {
    // Ignore sessionStorage restrictions.
  }
})();
