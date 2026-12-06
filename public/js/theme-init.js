(function () {
  'use strict';

  var STORAGE_KEY = 'pantrypal:v1';
  var resolved = 'light';

  try {
    var raw = window.localStorage ? window.localStorage.getItem(STORAGE_KEY) : null;
    if (raw) {
      var parsed = JSON.parse(raw);
      if (parsed && (parsed.theme === 'dark' || parsed.theme === 'light')) {
        resolved = parsed.theme;
      } else if (
        window.matchMedia &&
        window.matchMedia('(prefers-color-scheme: dark)').matches
      ) {
        resolved = 'dark';
      }
    } else if (
      window.matchMedia &&
      window.matchMedia('(prefers-color-scheme: dark)').matches
    ) {
      resolved = 'dark';
    }
  } catch (err) {
    resolved = 'light';
  }

  document.documentElement.dataset.theme = resolved;
})();
