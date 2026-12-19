// Aplikacja otwiera się i nagrywa partie także bez internetu. Pliki strony: najpierw sieć, potem zapas. Silnik i ikona: najpierw zapas.
const V = "szachy-20", FILES = ["./", "style.css?v=20", "core.js?v=20", "tempo.js?v=20", "board.js?v=20", "data.js?v=20", "analiza.js?v=20", "app.js?v=20", "stats.js?v=20", "train.js?v=20", "kurs.js?v=20", "lektor.js?v=20", "debiuty.js?v=20", "opis.js?v=20", "repertuar.js?v=20", "arena.js?v=20", "three.min.js", "arena.webp", "openings.js", "chess.min.js", "archivo.woff2", "archivo-ext.woff2", "apple-touch-icon.png", "sf19.js", "sf19.wasm"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && !k.startsWith("lektor")).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "./" : e.request, still = /stockfish|sf19|chess\.min|three\.min|openings|\/lektor\/[^/]+\.(mp3|json)$|\.(png|webp|woff2)$/.test(u.pathname) && !/spis\.json$/.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(key, copy))); } return r; });
  e.respondWith(still ? caches.match(key).then(r => r || net()) : Promise.race([net(), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match(key).then(r => r || net())));
});
