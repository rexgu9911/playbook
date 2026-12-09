// Gamie is English only (owner's decision, 2026-12-09: overseas English market first). The old Chinese interface swapped
// page text in place and re-inserted translated text as HTML, which could run a game title as code (audit 2026-12-09 S1),
// so it is gone. PB_I18N stays as a do-nothing stand-in so the callers in app.js, cloud.js and the studio keep working
// until the T(en, zh) cleanup removes them.
(() => {
  try { localStorage.removeItem('pb-lang'); } catch {}
  // the Chinese landing page now goes to the English one (old links and search results keep working)
  if (/\/ai-game-generator\/zh\//.test(location.pathname)) location.replace(location.pathname.replace(/zh\/(index\.html)?$/, '') + location.hash);
  document.documentElement.lang = 'en';
  const landing = /\/ai-game-generator\//.test(location.pathname);
  window.PB_I18N = { lang: 'en', rootLang: 'en', landing, tr: s => s, apply() {}, zh: false };
})();
