/**
 * The Guides menu (src/shared/navMenu.js) is a native <details>: it opens and
 * closes by its button with no script at all. This adds the three ways people
 * expect a menu to close on its own: Escape (focus goes back to the button),
 * a click or tap anywhere else, and Tab moving focus out of it.
 *
 * Escape is caught on window, in the capture phase, for two reasons. The
 * homepage's game list closes the open game on any Escape, page-wide, so an
 * Escape meant for the open menu must stop here. And Safari does not focus a
 * <summary> when it is clicked, so the key may never reach the menu itself.
 * With no menu open, Escape passes through untouched.
 */
(() => {
  const menus = document.querySelectorAll('details.nav-menu');
  if (menus.length === 0) return;

  window.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    const open = [...menus].find((menu) => menu.open);
    if (!open) return;
    event.stopPropagation();
    open.open = false;
    open.querySelector('summary').focus();
  }, true);

  for (const menu of menus) {
    menu.addEventListener('focusout', (event) => {
      if (menu.open && event.relatedTarget && !menu.contains(event.relatedTarget)) menu.open = false;
    });
  }

  document.addEventListener('pointerdown', (event) => {
    for (const menu of menus) {
      if (menu.open && !menu.contains(event.target)) menu.open = false;
    }
  });
})();
