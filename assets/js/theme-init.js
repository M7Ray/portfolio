/*
 * theme-init.js
 * Runs in <head> before first paint so the page never flashes the wrong theme.
 * Order of precedence: saved choice in localStorage → system preference → dark (default).
 */
(function () {
  'use strict';
  var root = document.documentElement;
  root.classList.add('js');

  var theme = null;
  try {
    theme = window.localStorage.getItem('mr-theme');
  } catch (e) {
    /* Storage can be blocked (privacy mode, some file:// contexts). Fall through to system preference. */
  }

  if (theme !== 'light' && theme !== 'dark') {
    var prefersLight = window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches;
    theme = prefersLight ? 'light' : 'dark';
  }

  root.setAttribute('data-theme', theme);
})();
