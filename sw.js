// Aplikacja otwiera się i nagrywa partie także bez internetu. Pliki strony: najpierw sieć, potem zapas. Silnik i ikona: najpierw zapas.
const V = "szachy-23", FILES = ["./", "style.css?v=23", "core.js?v=23", "tempo.js?v=23", "board.js?v=23", "data.js?v=23", "analiza.js?v=23", "app.js?v=23", "stats.js?v=23", "train.js?v=23", "kurs.js?v=23", "lektor.js?v=23", "debiuty.js?v=23", "opis.js?v=23", "repertuar.js?v=23", "nauka.js?v=23", "arena.js?v=23", "three.min.js", "arena.webp", "openings.js", "chess.min.js", "archivo.woff2", "archivo-ext.woff2", "apple-touch-icon.png", "sf19.js", "sf19.wasm"];
self.addEventListener("install", e => e.waitUntil(caches.open(V).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== V && !k.startsWith("lektor")).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener("fetch", e => {
  const u = new URL(e.request.url); if (e.request.method !== "GET" || u.origin !== location.origin) return;
  const key = e.request.mode === "navigate" ? "./" : e.request, still = /stockfish|sf19|chess\.min|three\.min|openings|\/lektor\/[^/]+\.(mp3|json)$|\.(png|webp|woff2)$/.test(u.pathname) && !/spis\.json$/.test(u.pathname);
  const net = () => fetch(e.request).then(r => { if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(V).then(c => c.put(key, copy))); } return r; });
  e.respondWith(still ? caches.match(key).then(r => r || net()) : Promise.race([net(), new Promise((_, no) => setTimeout(no, 4000))]).catch(() => caches.match(key).then(r => r || net())));
});
