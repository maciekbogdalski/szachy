"use strict";
// TEMPO, ZEGAR I RANKING. Tempo to dokładny zegar ("300+3") albo sama kategoria ("blitz").
// Kategorie liczone jak na Lichess: czas + 40 × dodatek. Ranking to Glicko-2 jak na Lichess: start 1500, osobno dla każdego tempa.
const KAT = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", classical: "Klasyczne" }, KATY = Object.keys(KAT);
const TEMPA = ["1+0", "3+0", "3+2", "5+0", "5+3", "10+0", "10+5", "15+10", "30+0", "30+20"];
const tcOf = p => { const [m, s] = p.split("+").map(Number); return m * 60 + "+" + s; }, exact = tc => /^\d+\+\d+$/.test(tc || "");
const cat = tc => { if (!tc) return null; if (KAT[tc]) return tc; if (!exact(tc)) return null; const [a, b] = tc.split("+").map(Number), t = a + 40 * b; return t < 180 ? "bullet" : t < 480 ? "blitz" : t < 1500 ? "rapid" : "classical"; };
const tcText = tc => { if (!exact(tc)) return ""; const [a, b] = tc.split("+").map(Number); return `${a % 60 ? (a / 60).toFixed(1).replace(".", ",") : a / 60}+${b}`; };
const tempoName = tc => (cat(tc) ? KAT[cat(tc)] + (exact(tc) ? " " + tcText(tc) : "") : "Bez zegara");

// Glicko-2 dla dwóch graczy, po każdej partii, w kolejności dat
const G2 = { scale: 173.7178, tau: .75, start: () => ({ r: 1500, rd: 500, v: .09, n: 0 }),
  one(a, b, s) { const { scale, tau } = this, mu = (a.r - 1500) / scale, phi = a.rd / scale, muj = (b.r - 1500) / scale, phj = b.rd / scale, g = 1 / Math.sqrt(1 + 3 * phj * phj / Math.PI ** 2), E = 1 / (1 + Math.exp(-g * (mu - muj))), v = 1 / (g * g * E * (1 - E)), d = v * g * (s - E);
    const A0 = Math.log(a.v * a.v), f = x => Math.exp(x) * (d * d - phi * phi - v - Math.exp(x)) / (2 * (phi * phi + v + Math.exp(x)) ** 2) - (x - A0) / (tau * tau); let A = A0, B; if (d * d > phi * phi + v) B = Math.log(d * d - phi * phi - v); else { let k = 1; while (f(A0 - k * tau) < 0) k++; B = A0 - k * tau; }
    let fA = f(A), fB = f(B); for (let i = 0; i < 60 && Math.abs(B - A) > 1e-6; i++) { const C = A + (A - B) * fA / (fB - fA), fC = f(C); if (fC * fB <= 0) { A = B; fA = fB; } else fA /= 2; B = C; fB = fC; }
    const vol = Math.exp(A / 2), pre = Math.sqrt(phi * phi + vol * vol), np = 1 / Math.sqrt(1 / (pre * pre) + 1 / v), nm = mu + np * np * g * (s - E);
    return { r: 1500 + nm * scale, rd: Math.max(45, Math.min(500, np * scale)), v: vol, n: a.n + 1 }; } };
// PUNKT STARTOWY Z LICHESS. Ranking każdego z Was w danym tempie z dnia startu (SINCE), z setek partii online.
// Dalej przesuwają go już tylko Wasze partie. Kto nie ma konta albo partii w danym tempie, startuje od rankingu drugiego gracza i wyniku meczu.
const Konta = (() => { const PERF = { bullet: "Bullet", blitz: "Blitz", rapid: "Rapid", classical: "Classical" }; let cache = store.get("li-rank", {}), busy = false;
  const json = async url => { const r = await fetch(url, { headers: { Accept: "application/json" } }); if (!r.ok) throw new Error(r.status); return r.json(); };
  async function one(u) { const [h, p] = await Promise.all([json(`${LI}/api/user/${encodeURIComponent(u)}/rating-history`), json(`${LI}/api/user/${encodeURIComponent(u)}`)]), [Y, M, D] = SINCE.split(".").map(Number), at = {}, now = {};
    for (const [k, name] of Object.entries(PERF)) { let r = null; for (const [y, m, d, v] of h.find(x => x.name === name)?.points || []) if (y * 1e4 + (m + 1) * 100 + d <= Y * 1e4 + M * 100 + D) r = v; const q = p.perfs?.[k]; at[k] = r; now[k] = q ? { r: q.rating, rd: q.rd, n: q.games, prov: !!q.prov } : null; }
    return { at, now, t: Date.now(), name: p.username || u }; }
  async function refresh(force) { const us = accounts().filter(Boolean); if (busy || !us.length) return; busy = true; let changed = false;
    for (const u of us) { if (!force && cache[u]?.t > Date.now() - 12 * 36e5) continue; try { cache[u] = await one(u); changed = true; } catch (e) { if (force) toast(`Nie znalazłem konta ${u} na Lichess.`); } }
    busy = false; if (changed) { store.set("li-rank", cache); if (route() === "statystyki" || route() === "mecz") draw(true); } }
  // Ranking startowy gracza w tempie k ("all": tempo, w którym gra na Lichess najwięcej): { r, rd, k } albo null.
  function base(u, k) { const c = u && cache[u]; if (!c) return null; if (k === "all") { const ks = ["blitz", "rapid", "classical", "bullet"].filter(x => base(u, x)).sort((a, b) => (c.now[b]?.n ?? 0) - (c.now[a]?.n ?? 0)); return ks.length ? base(u, ks[0]) : null; }
    const q = c.now[k], r = c.at[k] ?? (q && !q.prov && q.n >= 10 ? q.r : null); return r == null ? null : { r, rd: Math.max(80, Math.min(150, q?.rd ?? 80)), k }; }
  const seed = k => accounts().map(u => base(u, k)), now = (i, k) => { const c = cache[accounts()[i]]; if (!c) return null; const b = base(accounts()[i], k); return c.now[b?.k ?? k]?.r ?? null; };
  return { refresh, seed, now, base, PERF }; })();
// Para startowa: oba rankingi z Lichess albo jeden z Lichess, a drugi z wyniku meczu (różnica d punktów na korzyść Maćka).
const pairOf = (k, d) => { const [a, b] = Konta.seed(k); if (!a && !b) return null; return a && b ? [a, b] : a ? [a, { r: a.r - d, rd: Math.max(a.rd, 120) }] : [{ r: b.r + d, rd: Math.max(b.rd, 120) }, b]; };
// Wynik: { all, blitz, ... } i w każdym gracze [Maciek, Paola] oraz historia po każdej partii
// Ogólny zaczyna od stanu początkowego meczu (te partie znamy tylko jako wynik), potem liczy każdą partię od tego dnia.
function ratings() { const out = {}, list = games.filter(g => g.r != null && g.r >= -1 && g.d).slice().reverse(), s = startOf(), n = s[0] + s[1], q = Math.min(.99, Math.max(.01, n ? s[0] / n : .5)), d = 400 * Math.log10(q / (1 - q)), rd = Math.max(60, 500 / Math.sqrt(1 + n / 2));
  const sa = pairOf("all", d), a0 = sa ? [sa[0].r, sa[1].r] : [1500 + d / 2, 1500 - d / 2], rda = sa ? sa.map(x => Math.min(x.rd, rd)) : [rd, rd];
  out.all = { p: [{ r: a0[0], rd: rda[0], v: .06, n }, { r: a0[1], rd: rda[1], v: .06, n }], hist: [[a0[0], a0[1], "start"]], last: [0, 0], games: n, seed: n, li: !!sa };
  const fresh = k => { const sp = pairOf(k, d); return sp ? { p: sp.map(x => ({ r: x.r, rd: x.rd, v: .06, n: 0 })), hist: [[sp[0].r, sp[1].r, "start"]], last: [0, 0], games: 0, li: true } : { p: [G2.start(), G2.start()], hist: [], last: [0, 0], games: 0 }; };
  const put = (k, g) => { const x = (out[k] ??= fresh(k)), s0 = g.r < 0 ? .5 : g.r === 0 ? 1 : 0, a = G2.one(x.p[0], x.p[1], s0), b = G2.one(x.p[1], x.p[0], 1 - s0); x.last = [a.r - x.p[0].r, b.r - x.p[1].r]; x.p = [a, b]; x.hist.push([a.r, b.r, g.d]); x.games++; };
  for (const g of list) { if (counted(g)) put("all", g); const k = cat(g.tc); if (k) put(k, g); } return out; }
const rnum = x => Math.round(x.r) + (x.rd > 110 ? "?" : "");
const signed = d => (Math.round(d) > 0 ? "+" : Math.round(d) < 0 ? "−" : "±") + Math.abs(Math.round(d));
function rankTable(R, link) { const rows = ["all", ...KATY].filter(k => R[k]); if (!rows.length) return "";
  return `<section><h2>Ranking</h2><table class="rtab"><thead><tr><th></th><th>Maciek</th><th>Paola</th><th>Partie</th></tr></thead><tbody>${rows.map(k => `<tr><th>${k === "all" ? "Ogólny" : KAT[k]}</th><td>${rnum(R[k].p[0])}</td><td>${rnum(R[k].p[1])}</td><td>${R[k].games}</td></tr>`).join("")}</tbody></table>${link ? `<p class="sm"><a href="#statystyki" data-rank="1">Jak to liczę i wykresy</a></p>` : ""}</section>`; }
function rankView() { const R = ratings(), rows = ["all", ...KATY].filter(k => R[k]);
  const chart = x => { const h = x.hist, W = 320, H = 96, all = h.flatMap(v => [v[0], v[1]]), lo = Math.min(...all) - 10, hi = Math.max(...all) + 10, X = i => (h.length < 2 ? W / 2 : i / (h.length - 1) * W), Y = v => H - (v - lo) / (hi - lo) * H, path = p => h.map((v, i) => `${i ? "L" : "M"}${X(i).toFixed(1)} ${Y(v[p]).toFixed(1)}`).join("");
    return `<svg class="rchart" viewBox="0 -4 ${W} ${H + 8}" preserveAspectRatio="none" role="img" aria-label="Ranking po kolejnych partiach"><path d="M0 ${Y((h[0][0] + h[0][1]) / 2).toFixed(1)}H${W}" class="base"/><path d="${path(0)}" class="me"/><path d="${path(1)}" class="her"/></svg>`; };
  const acc = accounts(), have = acc.some(Boolean), pre = !have && auth?.user ? auth.user : "", startTxt = k => { const b = Konta.seed(k); return b.map((x, i) => `${NAMES[i]}: ${x ? `${Math.round(x.r)} (${KAT[x.k] ?? ""} na Lichess)` : "z wyniku meczu"}`).join(", "); };
  return `<section><p class="soft">Ranking liczę systemem Glicko-2, tak jak Lichess. ${have ? `Punktem startowym są Wasze rankingi z Lichess z ${day(SINCE, { day: "numeric", month: "long" })}: za nimi stoją setki partii online. Dalej przesuwają je już tylko partie między Wami.` : "Bez kont Lichess każde z Was zaczyna od 1500."} Wygrana z kimś mocniejszym daje więcej. Znak zapytania to ranking tymczasowy, póki partii jest mało.</p></section>
    <section class="rcard"><h2>Punkt startowy z Lichess</h2><p class="sm soft">${have ? esc(startTxt("all")) + "." : "Wpisz nazwy kont na Lichess. Kto nie ma konta, zacznie od rankingu drugiej osoby przesuniętego o wynik Waszego meczu."}</p>
      <form id="li-acc" class="liacc"><label><span class="sm">Maciek</span><input name="m" value="${esc(acc[0] || pre)}" placeholder="nazwa na Lichess" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="60"></label><label><span class="sm">Paola</span><input name="p" value="${esc(acc[1])}" placeholder="brak konta" autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="60"></label><button class="btn dark">${have ? "Zapisz zmiany" : "Licz od Lichess"}</button></form></section>
    ${rows.length ? rows.map(k => { const x = R[k]; return `<section class="rcard"><h2>${k === "all" ? "Ogólny" : KAT[k]}</h2><p class="sm soft">${k === "all" ? `${x.li ? `Start z rankingów Lichess z ${day(SINCE, { day: "numeric", month: "long" })} (bilans meczu ${startOf().map(pts).join(" : ")})` : `Start ze stanu meczu ${startOf().map(pts).join(" : ")}`}, potem każda partia od ${day(SINCE, { day: "numeric", month: "long" })}, także bez zegara.` : `Partie w tempie ${KAT[k].toLowerCase()}${x.li ? ", start z Lichess" : ""}.`} ${pl(x.games, "partia", "partie", "partii")}.</p>
      <div class="rduo">${[0, 1].map(i => { const ln = Konta.now(i, k); return `<div><span class="sm">${NAMES[i]}</span><b>${rnum(x.p[i])}</b><span class="sm soft">ostatnio ${signed(x.last[i])}${ln ? ` · Lichess ${ln}` : ""}</span></div>`; }).join("")}</div>${x.hist.length > 1 ? chart(x) : ""}</section>`; }).join("") : `<section><p class="soft">Ranking pojawi się po pierwszej partii.</p></section>`}
    <section><h2>Tempa</h2><p class="soft">Bullet do 3 minut, blitz do 8, rapid do 25, dłużej to klasyczne. Liczę czas na zegarze plus 40 dodatków, jak Lichess. Tempo ustawiasz przed nagrywaniem partii albo przy zapisie wyniku.</p></section>`; }

// ZEGAR. Stan w szkicu partii (rec.clk), liczony z prawdziwego czasu, więc zgaszony ekran go nie zatrzymuje.
// left: [białe, czarne] w ms, on: kolor, który teraz myśli (0 białe, 1 czarne, -1 stoi), at: od kiedy myśli
const Clock = { tick: 0,
  make(tc) { const [a] = tc.split("+").map(Number); return { left: [a * 1000, a * 1000], on: -1, at: 0, paused: false, flag: null }; },
  inc: tc => +tc.split("+")[1] * 1000,
  now(c, k) { return c.on === k && !c.paused ? Math.max(0, c.left[k] - (Date.now() - c.at)) : c.left[k]; },
  stop(c) { if (c.on >= 0 && !c.paused) { c.left[c.on] = Clock.now(c, c.on); } },
  pass(c, tc, k) { if (c.flag != null) return; Clock.stop(c); if (c.on === k) c.left[k] += Clock.inc(tc); c.on = 1 - k; c.at = Date.now(); c.paused = false; },
  pause(c) { if (c.on < 0 || c.flag != null) return; if (c.paused) { c.paused = false; c.at = Date.now(); } else { Clock.stop(c); c.paused = true; } },
  text(ms) { if (ms >= 36e5) { const h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4); return `${h}:${String(m).padStart(2, "0")}:${String(Math.floor(ms % 6e4 / 1000)).padStart(2, "0")}`; } const s = ms / 1000; return s < 10 ? `0:0${s.toFixed(1).replace(".", ",")}` : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`; } };
// Czy strona, która nie przegrała na czas, ma czym dać mata (FIDE: inaczej remis)
const canMate = (fen, color) => { const p = Object.values(placing(fen)).filter(x => (color === "w") === (x < "a") && !/k/i.test(x)); return p.some(x => /[pqr]/i.test(x)) || p.length > 1; };

// Zegar przy nagrywaniu: biegnie od drugiego ruchu (jak na Lichess), ruch na telefonie przełącza zegar.
let clockT = 0; const clockGo = () => { clockStop(); if (rec?.clk) { clockT = setInterval(paintClock, 100); paintClock(); } }, clockStop = () => { clearInterval(clockT); clockT = 0; };
function clockMoved(k) { const c = rec?.clk; if (!c) return; const n = rec.san.length; if (n === 2 && c.on < 0) { c.on = 0; c.at = Date.now(); } else if (n > 2) Clock.pass(c, rec.tc, k); }
function clockUndo() { const c = rec?.clk; if (!c || c.flag != null) return; Clock.stop(c); c.on = rec.san.length < 2 ? -1 : recChess.turn() === "w" ? 0 : 1; c.at = Date.now(); c.paused = false; }
function clockTap(p) { const c = rec?.clk; if (!c || c.flag != null) return; const k = p === rec.w ? 0 : 1; if (c.paused) { Clock.pause(c); } else if (c.on < 0) { c.on = 0; c.at = Date.now(); Snd.go("tock"); } else if (c.on === k) { Clock.pass(c, rec.tc, k); Snd.go("tock"); } else return; keepDraft(); paintClock(); }
function paintClock() { const c = rec?.clk; if (!c) return clockStop(); if (c.on >= 0 && !c.paused && c.flag == null && Clock.now(c, c.on) <= 0) return flagged(c.on);
  for (const e of $$("[data-clock]")) { const k = +e.dataset.clock, ms = Clock.now(c, k); e.textContent = Clock.text(ms); e.classList.toggle("low", ms < 2e4 && c.flag == null); e.classList.toggle("dead", c.flag === k); e.classList.toggle("run", c.on === k && !c.paused && c.flag == null); }
  for (const h of $$("[data-half]")) { const k = +h.dataset.half === rec.w ? 0 : 1; h.classList.toggle("run", c.on === k && !c.paused && c.flag == null); h.classList.toggle("dead", c.flag === k); const t = h.querySelector(".ch-hint"); if (t) t.textContent = c.flag === k ? "Koniec czasu" : c.on < 0 ? (k === 1 ? "Stuknij, żeby ruszyć zegar białych" : "") : c.paused ? "Pauza" : c.on === k ? "Twój czas. Po ruchu stuknij tutaj" : ""; }
  const p = $("#clk-pause"); if (p) { p.innerHTML = icon(c.paused ? I.play : I.pause); p.setAttribute("aria-label", c.paused ? "Wznów" : "Pauza"); p.disabled = c.on < 0 || c.flag != null; } }
function flagged(k) { const c = rec.clk; c.left[k] = 0; c.flag = k; c.on = -1; keepDraft(); clockStop(); paintClock(); Snd.go("bad"); const winner = k === 0 ? 1 - rec.w : rec.w, fen = rec.solo ? null : recChess.fen(), other = k === 0 ? "b" : "w", draw = fen && !canMate(fen, other);
  setTimeout(() => { if (!rec) return; resultSheet({ title: "Koniec czasu", sub: `${NAMES[k === 0 ? rec.w : 1 - rec.w]} przekroczył${k === 0 ? (rec.w ? "a" : "") : (rec.w ? "" : "a")} czas.${draw ? " Przeciwnik nie ma czym dać mata, więc to remis." : ""}`, r: draw ? -1 : winner, w: rec.w, tc: rec.tc, ...(rec.solo ? { solo: true } : { san: [...rec.san] }) }); }, 900); }
function clockView() { const top = rec.flip ? rec.w : 1 - rec.w, half = (p, up) => `<button class="ch ${p ? "her" : "me"}${up ? " up" : ""}" data-half="${p}"><span class="cn">${NAMES[p]}, ${p === rec.w ? "białe" : "czarne"}</span><b class="cclk" data-clock="${p === rec.w ? 0 : 1}"></b><span class="ch-hint sm"></span></button>`;
  return `<div class="clockonly">${half(top, true)}<div class="cmid"><button id="back" aria-label="Wróć, zegar zostaje w telefonie">${icon(I.back)}</button><span class="sm">${esc(tempoName(rec.tc))}</span><button id="clk-pause" aria-label="Pauza">${icon(I.pause)}</button><button id="rec-flip" aria-label="Zamień strony">${icon(I.flip)}</button><button class="btn gold" id="clk-end">Koniec</button></div>${half(1 - top, false)}</div>`; }
// Zapis kont Lichess: trafia do dziennika w studium, więc oba telefony liczą od tego samego punktu.
document.addEventListener("submit", e => { if (e.target.id !== "li-acc") return; e.preventDefault(); const f = new FormData(e.target), u = ["m", "p"].map(k => String(f.get(k) || "").trim().replace(/^https?:\/\/lichess\.org\/@\//, ""));
  if (!u.every(x => /^[\w-]{0,30}$/.test(x))) return toast("Nazwa konta może mieć tylko litery, cyfry, - i _."); note({ i: "konta", u }); toast(u.some(Boolean) ? "Pobieram rankingi z Lichess…" : "Ranking liczę od 1500."); Konta.refresh(true); after(); });
