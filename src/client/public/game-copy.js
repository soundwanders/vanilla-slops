/*
 * Click-to-copy, Details and the option filter on the server-rendered pages
 * (game pages, engine hubs, the guide).
 * Standalone (no bundle, CSP-safe as a same-origin script) — the SPA has its own
 * copy handling in ui/table.js; this covers the static game pages.
 */
(function () {
  function flash(el, cls, word) {
    el.classList.add(cls);
    var w = el.querySelector('.copy-word');
    if (w) {
      w.dataset.reset = w.dataset.reset || w.textContent;
      w.textContent = word;
      setTimeout(function () { w.textContent = w.dataset.reset; }, 1200);
    }
    setTimeout(function () { el.classList.remove(cls); }, 1200);
  }

  function copy(el) {
    var cmd = el.getAttribute('data-command');
    if (!cmd || !navigator.clipboard) return;
    navigator.clipboard.writeText(cmd)
      .then(function () { flash(el, 'copied', 'Copied'); })
      .catch(function () { flash(el, 'copy-failed', 'Failed'); });
  }

  // One row where it can be. Reset to the CSS base size, then shrink the font
  // until each command fits its box on a single line, but no smaller than 13px:
  // below that it gets hard to read. A command still too long at that size
  // wraps instead (.command-wraps, capped at four lines in table.css) rather
  // than being cut off. The full command lives in data-command, so copy never
  // loses any of it. Same fit as table.js's fitCommandText(); keep them in step.
  function fitCommands() {
    var codes = document.querySelectorAll('.option-command code');
    for (var i = 0; i < codes.length; i++) {
      var code = codes[i];
      code.style.fontSize = '';
      code.classList.remove('command-wraps', 'command-unbroken');
      if (!code.clientWidth) continue;
      var size = parseFloat(getComputedStyle(code).fontSize) || 16;
      var guard = 16;
      while (code.scrollWidth > code.clientWidth + 1 && size > 13 && guard-- > 0) {
        // Clamped: the base size is fluid, so whole-pixel steps from 17.175px
        // would otherwise land below the floor.
        size = Math.max(13, size - 1);
        code.style.fontSize = size + 'px';
      }
      if (code.scrollWidth > code.clientWidth + 1) {
        code.classList.add('command-wraps');
        // One unbroken token: break evenly, or the leading "-" wraps alone.
        if (!/\s/.test(code.textContent.trim())) code.classList.add('command-unbroken');
      }
    }
  }

  // Details opens an option's Effect, example, dates and the game's own
  // citation in place. The homepage's table.js does the same for its rows.
  function toggleDetail(btn) {
    var item = btn.closest('.launch-option');
    if (!item) return;
    var open = item.classList.toggle('detail-open');
    btn.setAttribute('aria-expanded', String(open));
    var label = btn.querySelector('.odt-label');
    if (label) label.textContent = open ? 'Less' : 'Details';
  }

  // The filter and the category chips are rendered hidden, so a page without
  // script never shows a control that does nothing. The match is the
  // homepage's (optionMatches in src/shared/optionRow.js); keep them in step.
  function matches(li, query, group) {
    if (query && (li.getAttribute('data-search') || '').indexOf(query) === -1) return false;
    if (group && (li.getAttribute('data-groups') || '').split('|').indexOf(group) === -1) return false;
    return true;
  }

  function setupFilter() {
    var box = document.querySelector('.option-filter');
    var input = box && box.querySelector('.option-filter-input');
    if (!input) return;
    box.hidden = false;
    var chipRow = document.querySelector('.option-chips');
    if (chipRow) chipRow.hidden = false;
    var chips = chipRow ? chipRow.querySelectorAll('.option-chip') : [];
    var items = document.querySelectorAll('.launch-option');
    var counter = box.querySelector('.option-filter-count');
    var empty = document.querySelector('.option-filter-empty');
    var tier = document.querySelector('.options-tier');
    var linux = document.querySelector('.options-linux');
    var group = '';
    function apply() {
      var q = input.value.trim().toLowerCase();
      var visible = 0;
      var linuxVisible = 0;
      for (var i = 0; i < items.length; i++) {
        var li = items[i];
        var show = matches(li, q, group);
        li.style.display = show ? '' : 'none';
        if (show) {
          visible++;
          if (linux && linux.contains(li)) linuxVisible++;
        }
      }
      var narrowed = Boolean(q || group);
      if (counter) counter.textContent = narrowed ? visible + ' of ' + items.length + ' shown' : '';
      if (empty) empty.hidden = !(narrowed && visible === 0);
      // The Linux heading goes with its last visible row. Same as table.js.
      if (tier) tier.hidden = !linuxVisible;
      if (visible) fitCommands();
    }
    input.addEventListener('input', apply);
    for (var c = 0; c < chips.length; c++) {
      chips[c].addEventListener('click', function (e) {
        var chosen = e.currentTarget;
        group = chosen.getAttribute('data-group') || '';
        for (var k = 0; k < chips.length; k++) chips[k].setAttribute('aria-pressed', String(chips[k] === chosen));
        apply();
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    document.addEventListener('click', function (e) {
      var btn = e.target.closest && e.target.closest('.option-detail-toggle');
      if (btn) toggleDetail(btn);
    });
    setupFilter();
    // A real <button> (the guide's flag tables) already answers Enter and Space
    // with a click, so only the role="button" boxes need the key handler.
    document.querySelectorAll('.flag-copy[data-command]').forEach(function (el) {
      el.addEventListener('click', function () { copy(el); });
    });
    document.querySelectorAll('.option-command[data-command]').forEach(function (el) {
      el.addEventListener('click', function () { copy(el); });
      el.addEventListener('keydown', function (e) {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); copy(el); }
      });
    });
    fitCommands();
    // Again once the web fonts are in: the fallback face is narrower, so a
    // command fitted before the swap can overflow after it.
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitCommands);
    var raf = 0;
    window.addEventListener('resize', function () {
      if (raf) cancelAnimationFrame(raf);
      raf = requestAnimationFrame(fitCommands);
    });
  });
})();
