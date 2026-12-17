// Aplikacja otwiera się i nagrywa partie także bez internetu. Pliki strony: najpierw sieć, potem zapas. Silnik i ikona: najpierw zapas.
const V = "szachy-8", FILES = ["./", "style.css?v=8", "core.js?v=8", "data.js?v=8", "app.js?v=8", "stats.js?v=8", "train.js?v=8", "arena.js?v=8", "three.min.js", "arena.webp", "openings.js", "chess.min.js", "archivo.woff2", "archivo-ext.woff2", "apple-touch-icon.png", "stockfish.wasm.js", "stockfish.wasm"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "./" : e.request, still = /stockfish|chess\.min|three\.min|openings|\.(png|webp|woff2)$/.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(key, copy))); } return r; });
  e.respondWith(still ? caches.match(key).then(r => r || net()) : Promise.race([net(), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match(key).then(r => r || net())));
});
