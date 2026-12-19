/*
 * Theme handling for every page: the homepage and the server-rendered ones.
 * Self-contained (no bundle, CSP-safe) and loaded as a classic render-blocking
 * script in <head>, so data-theme is set before first paint. The homepage used
 * to set it from its bundle, after the first paint, and showed a dark-mode
 * visitor the light theme fading out. Also binds the toggle; nothing else may,
 * or one click would flip the theme twice.
 */
(function () {
  var saved = null;
  try { saved = localStorage.getItem('theme'); } catch { /* private mode */ }
  var theme = saved || (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  // Details collapses only on a page with script (options.css). Set here,
  // before first paint, so the rows never show open and then snap shut.
  document.documentElement.classList.add('has-js');

  document.addEventListener('DOMContentLoaded', function () {
    var btn = document.getElementById('theme-toggle');
    if (!btn) return;
    btn.setAttribute('aria-pressed', String(theme === 'dark'));
    btn.addEventListener('click', function () {
      var cur = document.documentElement.getAttribute('data-theme');
      var next = cur === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', next);
      btn.setAttribute('aria-pressed', String(next === 'dark'));
      try { localStorage.setItem('theme', next); } catch { /* private mode */ }
    });
  });
})();
