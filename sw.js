// Aplikacja otwiera się i nagrywa partie także bez internetu. Pliki strony: najpierw sieć, potem zapas. Silnik i ikona: najpierw zapas.
const V = "szachy-24", FILES = ["./", "style.css?v=24", "core.js?v=24", "tempo.js?v=24", "board.js?v=24", "data.js?v=24", "analiza.js?v=24", "app.js?v=24", "stats.js?v=24", "train.js?v=24", "kurs.js?v=24", "lektor.js?v=24", "debiuty.js?v=24", "opis.js?v=24", "repertuar.js?v=24", "nauka.js?v=24", "arena.js?v=24", "three.min.js", "arena.webp", "openings.js", "chess.min.js", "archivo.woff2", "archivo-ext.woff2", "apple-touch-icon.png", "sf19.js", "sf19.wasm"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && !k.startsWith("lektor")).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "./" : e.request, still = /stockfish|sf19|chess\.min|three\.min|openings|\/lektor\/[^/]+\.(mp3|json)$|\.(png|webp|woff2)$/.test(u.pathname) && !/spis\.json$/.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(key, copy))); } return r; });
  e.respondWith(still ? caches.match(key).then(r => r || net()) : Promise.race([net(), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match(key).then(r => r || net())));
});
