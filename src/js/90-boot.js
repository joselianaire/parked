// ---------- start ----------
// The two typefaces come from Google Fonts. They are requested only after the page is up and working,
// so a slow or blocked font host can never leave the screen blank; the built-in fallback faces show until they arrive.
function refreshType() {
  if (!document.fonts || !document.fonts.load) return;
  Promise.all([document.fonts.load('400 20px "Bungee"'), document.fonts.load('700 20px "Andika"'), document.fonts.load('400 20px "Andika"')])
    .then(() => { if (G.on) bake(); else if (UI.screen === 'home') drawHome(); else if (UI.screen === 'profile') drawProfile(); })
    .catch(() => {});
}
function loadFonts() {
  try {
    const l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Andika:wght@400;700&family=Bungee&display=swap';
    l.onload = refreshType;
    document.head.appendChild(l);
  } catch (e) {}
}
let booted = false;
function boot(hot) {
  if (booted) return;
  booted = true;
  hot = hot || {};
  S = loadLocal();
  bindControls(); bindUI();
  let first = 'home';
  if (['home', 'map', 'garage', 'profile'].indexOf(hot.screen) >= 0) first = hot.screen;
  else if (hot.screen === 'game') first = 'map';
  showScreen(first);
  window.__parkBooted = true;
  clearTimeout(window.__parkWatch);
  if (document.readyState === 'complete') setTimeout(loadFonts, 0);
  else window.addEventListener('load', () => setTimeout(loadFonts, 0));
  // Look for progress saved to the signed-in account and fold it in.
  cloudInit(merged => {
    S = merged; saveLocal();
    if (G.on) G.cfg = cfgOf(G.carId);
    else if (!$('#modal').classList.contains('on')) showScreen(UI.screen);
  });
}
// Keep the player's place if the page is republished while it is open.
const hotApi = window.claude && window.claude.hot;
if (hotApi && typeof hotApi.snapshot === 'function') { try { hotApi.snapshot(() => ({ screen: UI.screen })); } catch (e) {} }
if (hotApi && typeof hotApi.ready === 'function') {
  try { hotApi.ready(boot); } catch (e) {}
  setTimeout(() => boot({}), 1500); // never wait on the viewer for longer than this
} else boot((hotApi && hotApi.data) || {});
