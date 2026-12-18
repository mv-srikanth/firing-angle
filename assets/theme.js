// Colour theme switch: Light, System or Dark, remembered in this browser.
// A tiny inline script in each page's <head> applies the saved choice before
// the first paint; this file wires up the buttons and keeps them in sync.
(() => {
  const KEY = 'fa-theme';
  const root = document.documentElement;
  const dark = matchMedia('(prefers-color-scheme: dark)');
  const saved = () => { try { return localStorage.getItem(KEY) || 'system'; } catch (e) { return 'system'; } };

  function apply(choice) {
    if (choice === 'light' || choice === 'dark') root.dataset.theme = choice;
    else delete root.dataset.theme;
    for (const b of document.querySelectorAll('[data-theme-set]')) {
      b.setAttribute('aria-pressed', String(b.dataset.themeSet === choice));
    }
    const isDark = choice === 'dark' || (choice === 'system' && dark.matches);
    let meta = document.querySelector('meta[name="theme-color"]');
    if (!meta) { meta = document.createElement('meta'); meta.name = 'theme-color'; document.head.append(meta); }
    meta.content = isDark ? '#0e1116' : '#ffffff';
  }

  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-theme-set]');
    if (!b) return;
    const choice = b.dataset.themeSet;
    try { choice === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, choice); } catch (err) { /* private mode */ }
    apply(choice);
  });
  dark.addEventListener('change', () => apply(saved()));
  apply(saved());
})();
