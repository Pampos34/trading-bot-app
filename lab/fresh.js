// The phone apps bring themselves up to date: they look for a new version every five minutes and whenever the app comes to the front.
// The page then starts again by itself, but never under his finger: only just after opening the app, out of sight, or after a minute without a touch.
(() => {
  const W = navigator.serviceWorker; if (!W || window.DKB) return;
  let old = !!W.controller, fresh = false, touch = 0, front = Date.now(), looked = Date.now();
  const typing = () => { const a = document.activeElement; return !!a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable); };
  const turn = () => { if (!fresh || typing()) return; const now = Date.now(); if (document.hidden || now - touch > 6e4 || touch < front && now - front < 15e3) { fresh = false; location.reload(); } };
  const look = () => { looked = Date.now(); W.ready.then(r => r.update()).catch(() => {}); };
  W.addEventListener("controllerchange", () => { if (old) { fresh = true; turn(); } old = true; });
  ["pointerdown", "keydown", "wheel"].forEach(e => addEventListener(e, () => { touch = Date.now(); }, { passive: true, capture: true }));
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { front = Date.now(); if (front - looked > 2e4) look(); } turn(); });
  setInterval(() => { turn(); if (!document.hidden && Date.now() - looked > 3e5) look(); }, 5000);
})();
