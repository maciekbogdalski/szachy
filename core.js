"use strict";
// Szachy: wspólne narzędzia. Rysowanie szachownicy, oceny według wzorów Lichess i czytanie partii z PGN.
// Stan początkowy to wynik z dnia, w którym powstała aplikacja. Od SINCE liczą się partie z opracowania i wyniki dopisane w aplikacji.
const START = [49, 42], SINCE = "2026.12.17", NAMES = ["Maciek", "Paola"], OF = ["Maćka", "Paoli"], LI = "https://lichess.org";
// iPhone w Safari: gdy strona się przewija, pasek Safari chowa się, a pierwsze stuknięcie przy dolnej krawędzi tylko go wysuwa.
// Dlatego w Safari przewija się wnętrze strony, a nie cała strona: pasek zostaje na miejscu i przyciski na dole działają za pierwszym razem.
const SHELL = /iP(hone|od|ad)/.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent)), ALONE = navigator.standalone || matchMedia("(display-mode: standalone)").matches;
if (SHELL && !ALONE) document.documentElement.classList.add("shell");
const page = () => (document.documentElement.classList.contains("shell") ? document.body : document.scrollingElement || document.documentElement);
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], esc = s => String(s).replace(/[&<>"']/g, c => "&#" + c.charCodeAt(0) + ";");
const store = { get(k, or = null) { try { const v = localStorage.getItem(k); return v == null ? or : JSON.parse(v); } catch { return or; } }, set(k, v) { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { toast("Telefon nie ma miejsca na zapis danych aplikacji."); } } };
const pl = (n, a, b, c) => n + " " + (n === 1 ? a : n % 10 > 1 && n % 10 < 5 && !(n % 100 > 11 && n % 100 < 15) ? b : c);
const half = s => s.replace("0½", "½"), pts = n => Math.floor(n) + (n % 1 ? "½" : ""), dec = n => (Math.round(n * 10) / 10).toString().replace(".", ","), mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const ms = d => { const [y, m, n] = d.split(".").map(Number); return Date.UTC(y, m - 1, n); };
const day = (d, o = { day: "numeric", month: "short" }) => new Intl.DateTimeFormat("pl-PL", { ...o, timeZone: "UTC" }).format(ms(d));
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, "0")).join("."); };
const when = t => new Intl.DateTimeFormat("pl-PL", { day: "numeric", month: "long", hour: "numeric", minute: "2-digit" }).format(t);
let toastT;
// Krótki komunikat na dole. act: {label, run}, na przykład cofnięcie.
const toast = (text, act) => { const t = $("#toast"); t.innerHTML = `<span>${esc(text)}</span>${act ? `<button>${esc(act.label)}</button>` : ""}`; if (act) t.lastChild.onclick = () => { t.classList.remove("on"); act.run(); }; t.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove("on"), act ? 7000 : 4500); };
const icon = d => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>`;

// FIGURY: własne sylwetki w polu 100 × 100
const FOOT = "L82 81L82 88L92 92L92 100L8 100L8 92L18 88L18 81L25 81", NECK = "L71 45L71 51L61 51Q62 70 75 81" + FOOT + "Q38 70 39 51L29 51L29 45L37 45";
const SHAPE = { k: "M44 0L56 0L56 4.5L67 4.5L67 11L56 11L56 16.5Q72 16.5 80 25L63 45" + NECK + "L20 25Q28 16.5 44 16.5L44 11L33 11L33 4.5L44 4.5Z",
  q: "M50 0Q57 0 57 4.5Q57 8 54 9L60 20L73 10L76 22L92 16L82 34Q76 40 63 45" + NECK + "Q24 40 18 34L8 16L24 22L27 10L40 20L46 9Q43 8 43 4.5Q43 0 50 0Z",
  b: "M50 5Q57 5 57 10Q57 14 54 15.5Q60 19 65 25L51 37L56 41L69 30Q76 40 63 47L71 47L71 53L61 53Q62 70 75 81" + FOOT + "Q38 70 39 53L29 53L29 47L37 47Q20 36 35 25Q40 19 46 15.5Q43 14 43 10Q43 5 50 5Z",
  n: "M8 100L8 92L18 88L18 82L24 82Q24 68 45 54Q36 52 30 56L19 63Q6 60 5 49L27 27Q29 18 39 14L39 4L52 12Q88 18 90 56Q90 72 81 82L82 82L82 88L92 92L92 100Z",
  r: "M16 14L33 14L33 22L42 22L42 14L58 14L58 22L67 22L67 14L84 14L84 34L70 42L74 79L82 81L82 88L92 92L92 100L8 100L8 92L18 88L18 81L26 79L30 42L16 34Z",
  p: "M50 17C70 17 76 29 72 38Q69 44 63 47L73 47L73 53L62 53Q63 71 76 81" + FOOT + "Q37 71 38 53L27 53L27 47L37 47Q31 44 28 38C24 29 30 17 50 17Z" };
const figure = k => `<svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" style="aspect-ratio:.62"><path fill="currentColor" d="${SHAPE[k]}"/></svg>`, face = p => figure(p ? "q" : "k");
{ const d = document.createElement("div"); d.style.cssText = "position:absolute;width:0;height:0;overflow:hidden";
  d.innerHTML = `<svg><defs>${[["ivory", "#f1f3ec", "#ffffff", "#eef1e8", "#b4bdb0"], ["ebony", "#2b3033", "#555d61", "#191c1e", "#050606"]].map(([id, a, b, c, e]) => `<linearGradient id="${id}"><stop offset=".1" stop-color="${a}"/><stop offset=".34" stop-color="${b}"/><stop offset=".6" stop-color="${c}"/><stop offset=".92" stop-color="${e}"/></linearGradient>`).join("")}</defs>${["w", "b"].flatMap(c => Object.entries(SHAPE).map(([k, p]) => `<symbol id="${c}${k}" viewBox="0 0 100 100"><path transform="translate(${k === "p" ? 22 : 16} ${k === "p" ? 16 : 7}) scale(${k === "p" ? ".56 .76" : ".68 .86"})" d="${p}" vector-effect="non-scaling-stroke" fill="url(#${c === "w" ? "ivory" : "ebony"})" stroke="${c === "w" ? "#22282a" : "#dfe5dc"}" style="stroke-width:var(--sw,${c === "w" ? 1 : .6})" stroke-linejoin="round"/>${k === "n" ? `<circle cx="38" cy="32" r="3" fill="${c === "w" ? "#1b1d20" : "#f3f4f2"}"/>` : ""}</symbol>`)).join("")}</svg>`; document.body.append(d); }
// Duże figury: toczone z osobnych pierścieni, każdy z własnym światłem. p: 0 król, 1 hetman, tone: ivory albo ebony.
const TURNED = ["M3 97Q3 91 8 90.500H54Q59 91 59 97V99Q59 101 56 101H6Q3 101 3 99Z", "M9 90.500Q9 84.500 14 84H48Q53 84.500 53 90.500Z", "M13.500 84Q13.500 80 17 80H45Q48.500 80 48.500 84Z", "M17.500 80C23.500 71 25 61 25.400 49H36.600C37 61 38.500 71 44.500 80Z", "M17.500 47.500Q17.500 44.800 21 44.800H41Q44.500 44.800 44.500 47.500T41 50.200H21Q17.500 50.200 17.500 47.500Z", "M21.500 44.800Q21.500 41 24.500 41H37.500Q40.500 41 40.500 44.800Z"],
  HEAD = [["M24.500 41C23 34 17.500 29 15 21.500Q14.500 19.600 16.500 19Q31 13 45.500 19Q47.500 19.600 47 21.500C44.500 29 39 34 37.500 41Z", "M17 24.600Q31 19.600 45 24.600L44 27.200Q31 22.600 18 27.200Z", "M28.400 16.200L29.200 9.800L23.300 10.600V4.900L29.200 5.700L28.400 .8H33.600L32.800 5.700L38.700 4.900V10.600L32.800 9.800L33.600 16.200Z"],
  ["M24.500 41C23.500 35 18 31 14 16.500L21 21.500L23 14L28 20L31 12L34 20L39 14L41 21.500L48 16.500C44 31 38.500 35 37.500 41Z", "M20.600 31.500Q31 27 41.400 31.500L40 34.300Q31 30.400 22 34.300Z", ...[[13.700, 14.600, 2], [22.900, 11.900, 2], [31, 8, 3.400], [39.100, 11.900, 2], [48.300, 14.600, 2]].map(([x, y, r]) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`)]];
const statue = (p, tone = p ? "ebony" : "ivory") => { const dark = tone === "ebony"; return `<svg viewBox="0 0 62 106" aria-hidden="true"><ellipse cx="31" cy="101.500" rx="30" ry="3.600" fill="#000" opacity="${dark ? .6 : .18}"/><g fill="url(#${tone})" stroke="${dark ? "#8b9498" : "#8a958b"}" stroke-width="${dark ? .5 : .6}" vector-effect="non-scaling-stroke">${[...TURNED, ...HEAD[p]].map(d => `<path d="${d}"/>`).join("")}</g></svg>`; };
// Kto co zbił: {w: figury zbite przez białe, b: przez czarne, d: przewaga białych w punktach}
const taken = fen => { const n = {}, full = { p: 8, n: 2, b: 2, r: 2, q: 1 }, val = { p: 1, n: 3, b: 3, r: 5, q: 9 }; for (const c of fen.split(" ")[0]) if (/[a-z]/i.test(c)) n[c] = (n[c] || 0) + 1;
  const list = up => ["q", "r", "b", "n", "p"].flatMap(k => Array(Math.max(0, full[k] - (n[up ? k.toUpperCase() : k] || 0))).fill(k)), sum = up => Object.keys(val).reduce((s, k) => s + val[k] * (n[up ? k.toUpperCase() : k] || 0), 0); return { w: list(false), b: list(true), d: sum(true) - sum(false) }; };
const DARK = Array.from({ length: 64 }, (_, i) => [i % 8, i >> 3]).filter(([x, y]) => (x + y) % 2).map(([x, y]) => `M${x} ${y}h1v1h-1z`).join("");
// fen → szachownica. hl: pola ostatniego ruchu, dots: pola, na które można stanąć, arrow: [z, na]
function board(fen, o = {}) { const at = s => { const x = s.charCodeAt(0) - 97, y = 8 - s[1]; return o.flip ? [7 - x, 7 - y] : [x, y]; }, rect = (s, c, a) => { const [x, y] = at(s); return `<rect x="${x}" y="${y}" width="1" height="1" fill="${c}" opacity="${a}"/>`; };
  let men = "", marks = (o.hl || []).map(s => rect(s, "var(--amber)", .62)).join("") + (o.sel ? rect(o.sel, "var(--amber)", .9) : "") + (o.bad ? rect(o.bad, "#e2553b", .75) : "");
  fen.split(" ")[0].split("/").forEach((r, y) => { let x = 0; for (const c of r) { if (+c) { x += +c; continue; } const s = "abcdefgh"[x] + (8 - y), [a, b] = at(s); men += `<use data-sq="${s}" href="#${c < "a" ? "w" : "b"}${c.toLowerCase()}" x="${a}" y="${b}" width="1" height="1"/>`; x++; } });
  const dots = (o.dots || []).map(m => { const [x, y] = at(m.to); return m.captured ? `<circle cx="${x + .5}" cy="${y + .5}" r=".43" fill="none" stroke="#1b1d20" stroke-width=".09" opacity=".45"/>` : `<circle cx="${x + .5}" cy="${y + .5}" r=".16" fill="#1b1d20" opacity=".4"/>`; }).join("");
  let arrow = ""; if (o.arrow) { const [a, b] = at(o.arrow[0]), [c, d] = at(o.arrow[1]), l = Math.hypot(c - a, d - b), ux = (c - a) / l, uy = (d - b) / l, ex = c + .5 - ux * .12, ey = d + .5 - uy * .12, bx = ex - ux * .42, by = ey - uy * .42; arrow = `<g opacity=".88" fill="#f6c150"><path d="M${a + .5 + ux * .3} ${b + .5 + uy * .3}L${bx} ${by}" stroke="#f6c150" stroke-width=".17"/><path d="M${ex} ${ey}L${bx - uy * .27} ${by + ux * .27}L${bx + uy * .27} ${by - ux * .27}Z"/></g>`; }
  const names = o.mini ? "" : [...Array(8).keys()].map(i => { const f = "abcdefgh"[o.flip ? 7 - i : i], r = o.flip ? i + 1 : 8 - i; return `<text x="${i + .93}" y="7.94" text-anchor="end" style="font-size:.2px;fill:#1b1d20" opacity=".55">${f}</text><text x=".05" y="${i + .22}" style="font-size:.2px;fill:#1b1d20" opacity=".55">${r}</text>`; }).join("");
  return `<svg class="brd" viewBox="0 0 8 8" role="img" aria-label="${esc(o.label || "Szachownica")}"><rect width="8" height="8" fill="var(--sq1)"/><path d="${DARK}" fill="var(--sq2)"/>${marks}${names}${men}${dots}${arrow}</svg>`; }
const promote = c => new Promise(done => { const d = $("#promo"); d.firstElementChild.innerHTML = ["q", "r", "b", "n"].map((k, i) => `<button data-k="${k}" aria-label="${["Hetman", "Wieża", "Goniec", "Skoczek"][i]}"><svg viewBox="0 0 100 100"><use href="#${c}${k}"/></svg></button>`).join(""); let k = null; d.onclick = e => { const b = e.target.closest("[data-k]"); if (b) { k = b.dataset.k; d.close(); } }; d.onclose = () => done(k); d.showModal(); });

// OCENY: wzory Lichess na szansę wygranej, dokładność i klasy błędów
const win = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, cp)))) - 1), free = cp => 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
const moveAcc = (a, b) => (b >= a ? 100 : Math.max(0, Math.min(100, 103.1668100711649 * Math.exp(-0.04354415386753951 * (a - b)) - 2.166924740191411)));
const gameAcc = (w, each) => { const n = Math.min(8, Math.max(2, Math.floor((w.length - 1) / 10))), sd = x => { const m = mean(x); return Math.max(.5, Math.min(12, Math.sqrt(mean(x.map(v => (v - m) ** 2))))); };
  const wins = [...Array(n - 2).fill(w.slice(0, n)), ...Array.from({ length: w.length - n + 1 }, (_, i) => w.slice(i, i + n))].map(sd);
  return [0, 1].map(c => { let t = 0, v = 0, h = 0, k = 0; each.forEach((a, i) => { if (i % 2 !== c) return; const q = wins[i] ?? .5; t += a * q; v += q; h += 1 / Math.max(1, a); k++; }); return (t / v + k / h) / 2; }); };
const judge = (a, b, side) => { if (b.m === 0) return ""; const mate = e => ("m" in e ? Math.sign(e.cp) * side : 0), step = v => (v > 999 ? "?!" : v > 700 ? "?" : "??");
  if (!mate(a) && !mate(b)) { const d = free(a.cp * side) - free(b.cp * side); return d >= 15 ? "??" : d >= 10 ? "?" : d >= 5 ? "?!" : ""; }
  if (mate(b) < 0 && !mate(a)) return step(-a.cp * side); if (mate(a) > 0 && mate(b) <= 0) return mate(b) ? "??" : step(b.cp * side); return ""; };
const PL = { "Sicilian Defense": "Obrona sycylijska", "Italian Game": "Partia włoska", "Ruy Lopez": "Partia hiszpańska", "French Defense": "Obrona francuska", "Caro-Kann Defense": "Obrona Caro-Kann", "Scotch Game": "Partia szkocka", "Queen's Gambit": "Gambit hetmański", "Queen's Gambit Declined": "Gambit hetmański", "Queen's Gambit Accepted": "Gambit hetmański", "King's Indian Defense": "Obrona królewsko-indyjska", "Scandinavian Defense": "Obrona skandynawska", "Queen's Pawn Game": "Debiut piona hetmańskiego", "Vienna Game": "Partia wiedeńska", "English Opening": "Partia angielska", "Philidor Defense": "Obrona Philidora", "Russian Game": "Obrona rosyjska", "Four Knights Game": "Partia czterech skoczków", "King's Gambit": "Gambit królewski", "Pirc Defense": "Obrona Pirca", "King's Pawn Game": "Debiut piona królewskiego", "Center Game": "Partia centralna", "Bishop's Opening": "Debiut gońca", "London System": "System londyński", "Nimzo-Indian Defense": "Obrona Nimzowitscha", "Slav Defense": "Obrona słowiańska", "Dutch Defense": "Obrona holenderska" };
const keyOf = san => { let h = 5381; for (const c of san.join(" ")) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36) + san.length; };

// PARTIE
const parse = text => text.replace(/\r/g, "").split(/\n\n+(?=\[Event )/).map(chunk => { const tag = k => chunk.match(new RegExp("\\[" + k + ' "([^"]*)"'))?.[1] ?? "", has = (k, i) => tag(k).toLowerCase().includes(NAMES[i].toLowerCase());
  const w = has("White", 0) || has("Black", 1) ? 0 : has("White", 1) || has("Black", 0) ? 1 : -1, res = tag("Result").replace("½-½", "1/2-1/2"), url = tag("ChapterURL");
  if (w < 0 || tag("FEN") || !/^(1-0|0-1|1\/2-1\/2)$/.test(res)) return null;
  const san = [], nag = [], best = [], ev = [], body = chunk.slice(chunk.lastIndexOf("]\n") + 2); let depth = 0;
  for (const [tok] of body.matchAll(/\{[^}]*\}|\(|\)|[^\s(){}]+/g)) { if (tok === "(") depth++; else if (tok === ")") depth--; else if (depth) continue;
    else if (tok[0] === "{") { const i = san.length - 1, e = tok.match(/%eval (#?)(-?[\d.]+)/), b = tok.match(/\. (\S+) was best|Lepsze było (\S+?)\.(?=\s|$)/); if (i < 0) continue; if (b) best[i] = b[1] ?? best[i] ?? b[2];
      if (e) ev[i] = e[1] ? { m: Math.abs(+e[2]), cp: e[2] === "0" ? (i % 2 ? -1000 : 1000) : e[2][0] === "-" ? -1000 : 1000 } : { cp: Math.round(e[2] * 100) }; }
    else if (!/^(\d+\.+|\*|1-0|0-1|1\/2-1\/2|\$\d+)$/.test(tok)) { const m = tok.replace(/^\d+\.+/, "").match(/^(.*?)([?!]*)$/); if (m[1]) { san.push(m[1]); nag.push(m[2]); } } }
  const o = tag("Opening").split(":")[0];
  return finish({ tc: /^\d+\+\d+$/.test(tag("TimeControl")) ? tag("TimeControl") : "", id: url.split("/").pop() || "x" + keyOf(san), url, d: /^\d{4}\.\d\d\.\d\d$/.test(tag("Date")) ? tag("Date") : tag("UTCDate") || SINCE, w, res, eco: tag("ECO").replace("?", ""), full: tag("Opening").replace(/^\?$/, ""), noted: chunk.includes("Lepsze było"), o: PL[o] ?? o.replace(/^\?$/, ""), san, nag, best, ev });
}).filter(Boolean);
function finish(g) { g.r ??= g.res === "1-0" ? g.w : g.res === "0-1" ? 1 - g.w : -1; const n = g.san.length, own = x => (g.w ? [x[1], x[0]] : x); let full = n > 5 && g.san.every((_, i) => g.ev[i]);
  if (!full) { const loc = evals[keyOf(g.san)]; if (loc && n > 5) { g.ev = loc.ev.map((v, i) => (typeof v === "number" ? { cp: v } : { m: Math.abs(parseInt(v.slice(1))), cp: v[1] === "-" ? -1000 : v === "#0" ? (i % 2 ? -1000 : 1000) : 1000 })); g.best = loc.best; g.nag = g.san.map((_, i) => judge(i ? g.ev[i - 1] : { cp: 15 }, g.ev[i], i % 2 ? -1 : 1)); g.local = full = true; } }
  else if (g.noted) g.nag = g.san.map((_, i) => judge(i ? g.ev[i - 1] : { cp: 15 }, g.ev[i], i % 2 ? -1 : 1));   // oceny Lichess mają pierwszeństwo przed dopiskami aplikacji
  if (full) { g.ws = [win(15), ...g.ev.map(e => win(e.cp))]; g.each = g.san.map((_, i) => (i % 2 ? moveAcc(100 - g.ws[i], 100 - g.ws[i + 1]) : moveAcc(g.ws[i], g.ws[i + 1]))); g.acc = own(gameAcc(g.ws, g.each)); }
  g.err = {}; for (const q of ["??", "?", "?!"]) g.err[q] = own([0, 1].map(c => g.nag.filter((x, i) => i % 2 === c && x === q).length)); return g; }
const seat = (g, p) => (g.w === p ? 0 : 1), mover = (g, i) => (i % 2 === 0 ? g.w : 1 - g.w), gain = (g, p) => (g.r < 0 ? .5 : g.r === p ? 1 : 0), dropOf = (g, i) => (i % 2 ? g.ws[i + 1] - g.ws[i] : g.ws[i] - g.ws[i + 1]), chance = (g, i, p) => (seat(g, p) ? 100 - g.ws[i] : g.ws[i]);
const lines = new Map(), replay = g => { if (lines.has(g.id)) return lines.get(g.id); const c = new Chess(), out = [{ fen: c.fen() }]; for (const s of g.san) { const m = c.move(s, { sloppy: true }); if (!m) break; out.push({ fen: c.fen(), from: m.from, to: m.to }); } lines.set(g.id, out); return out; };
const toSquares = (fen, san) => { if (!san) return null; const c = new Chess(fen), m = c.move(san, { sloppy: true }); return m && [m.from, m.to]; };

