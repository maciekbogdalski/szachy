// Pogłębione kursy biblioteki: dla każdego debiutu i każdej strony osobne drzewo jak w Chessable.
// Twoje ruchy: wszystkie ruchy teorii z biblioteki (każdy nazwany wariant), a dalej ruch silnika lub najczęstszy dobry ruch.
// Ruchy przeciwnika: wszystko, co gracze 1400–2000 na Lichess grają w co najmniej kilku procentach partii, ruchy teorii
// i, bez danych, najlepsze ruchy silnika. Częste złe ruchy przeciwnika to typowe błędy z linią kary.
// Uruchamia: node narzedzia/glebokie.mjs [id...]   Zmienne: LICHESS_TOKEN, STOCKFISH, OPENINGS_DIR, CACHE, WORKERS, LIMIT_MIN
import fs from "fs"; import vm from "vm"; import { spawn } from "child_process"; import { createRequire } from "module";
const require = createRequire(import.meta.url); globalThis.Chess = require("chess.js").Chess;
vm.runInThisContext(fs.readFileSync("opis.js", "utf8") + ";globalThis.OPIS = OPIS;");
const TOKEN = process.env.LICHESS_TOKEN || "", SF = process.env.STOCKFISH || "/usr/games/stockfish", CACHE = process.env.CACHE || "narzedzia/.cache-explorer.json", WORKERS = +(process.env.WORKERS || 3), LIMIT = +(process.env.LIMIT_MIN || 0) * 6e4, T0 = Date.now(), VERSION = 1;
const CFG = JSON.parse(fs.readFileSync("narzedzia/biblioteka.json", "utf8")), only = process.argv.slice(2), sleep = t => new Promise(r => setTimeout(r, t));
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {}, epd = fen => fen.split(" ").slice(0, 4).join(" ");
const S = { minShare: 4, minShareMistake: 2, minGames: 50, minReach: 0.02, mistakeCp: 120, maxPly: 24, autoPly: 22, maxNodes: 900, ownAuto: 6 };

// ---------- Stockfish: pula silników ----------
function engine() { const p = spawn(SF); let buf = "", wait = null; p.stdout.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); wait?.(l); } });
  const send = s => p.stdin.write(s + "\n"), until = (pred, each) => new Promise(r => { wait = l => { each?.(l); if (pred(l)) { wait = null; r(l); } }; });
  let q = Promise.resolve(); const lock = fn => (q = q.then(fn, fn));
  const ready = (async () => { send("uci"); await until(l => l === "uciok"); send("setoption name Threads value 1"); send("setoption name Hash value 64"); send("isready"); await until(l => l === "readyok"); })();
  const go = (fen, depth, mpv = 1) => lock(async () => { await ready; const side = fen.split(" ")[1], lines = []; send(`setoption name MultiPV value ${mpv}`); send(`position fen ${fen}`); send(`go depth ${depth}`);
    await until(l => l.startsWith("bestmove"), l => { const m = l.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)$/); if (m && !/ (lowerbound|upperbound) /.test(l)) { const v = +m[3] * (side === "w" ? 1 : -1); lines[+m[1] - 1] = m[2] === "cp" ? { cp: v, pv: m[4].split(" ") } : { m: v, pv: m[4].split(" ") }; } });
    return lines.filter(Boolean); });
  return { go, quit: () => send("quit") }; }
const score = (e, side) => e == null ? -1e6 : e.m != null ? (e.m > 0 ? 1 : -1) * (100000 - Math.abs(e.m) * 100) * (side === "w" ? 1 : -1) : e.cp * (side === "w" ? 1 : -1), ev = e => (e.m != null ? { m: e.m } : { cp: e.cp });
const toMove = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), uciOf = m => m.from + m.to + (m.promotion || ""), sanOf = (fen, u) => new Chess(fen).move(toMove(u))?.san;

// ---------- Lichess explorer: jedno zapytanie naraz, przerwa między zapytaniami ----------
let xq = Promise.resolve(), xn = 0;
const explorer = fen => { if (!TOKEN) return Promise.resolve(null); const key = "lichess|" + epd(fen); if (cache[key]) return Promise.resolve(cache[key]);
  return (xq = xq.then(async () => { if (cache[key]) return cache[key]; const url = `https://explorer.lichess.ovh/lichess?variant=standard&speeds=blitz,rapid,classical&ratings=1400,1600,1800,2000&fen=${encodeURIComponent(fen)}&moves=15&topGames=0&recentGames=0`;
    for (let k = 0; k < 6; k++) { const r = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}`, "User-Agent": "szachy-biblioteka (github.com/maciekbogdalski/szachy)" } }).catch(() => null); if (!r) { await sleep(3000); continue; } if (r.status === 429) { console.log("explorer 429, czekam 60 s"); await sleep(60000); continue; } if (!r.ok) { console.log("explorer", r.status); return null; }
      const j = await r.json(), out = { n: j.white + j.draws + j.black, moves: j.moves.map(m => ({ san: m.san, n: m.white + m.draws + m.black, w: m.white, d: m.draws, b: m.black })) }; cache[key] = out; xn++; await sleep(250); if (xn % 200 === 0) saveCache(); return out; }
    return null; })); };
const saveCache = () => { fs.writeFileSync(CACHE + ".tmp", JSON.stringify(cache)); fs.renameSync(CACHE + ".tmp", CACHE); };

// ---------- Szkielet teorii z biblioteki ----------
// Drzewo {san, n (nazwa), kids} z ruchów teorii (t) i przedłużeń silnika (e) kursu biblioteki; inCourse: od kiedy wolno dokładać ruchy z bazy.
function skeleton(K) { const T = JSON.parse(fs.readFileSync(`debiuty/bib/${K.id}.json`, "utf8")), N = T.n, kids = N.map(() => []); N.forEach((n, i) => { if (n.p >= 0 && (n.t === "t" || n.t === "e")) kids[n.p].push(i); });
  const re = K.wzorzec ? new RegExp(K.wzorzec) : null, pre = K.reszta != null ? K.reszta.split(" ").filter(Boolean).length : 0;
  const mk = (i, ply, inside) => { const n = N[i], here = inside || (re ? !!(n.n && re.test(n.n)) : ply >= pre + 1); return { san: n.s, n: n.n, eco: n.eco, w: n.w || 1, src: n.t === "t" ? "teoria" : "silnik", inCourse: here, kids: kids[i].map(k => mk(k, ply + 1, here)) }; };
  return { T, root: { kids: kids[0].map(k => mk(k, 1, false)), inCourse: false } }; }

// ---------- Budowa drzewa dla jednej strony ----------
async function build(K, side, E) { const { T, root: sk } = skeleton(K), nodes = [], warn = [];
  const add = n => { n.i = nodes.length; nodes.push(n); return n; }, root = add({ p: -1, f: new Chess().fen(), t: "start" });
  const queue = [{ node: root, cur: sk, reach: 1, ply: 0, inside: false }];
  // Wszerz: najpierw płytkie pozycje, żeby limit pozycji obciął najrzadsze końcówki, a nie całe warianty.
  while (queue.length) { queue.sort((a, b) => b.reach - a.reach); const { node, cur, reach, ply, inside } = queue.shift(); if (nodes.length >= S.maxNodes) break;
    const c = new Chess(node.f), turn = c.turn(), ours = turn === side; if (c.game_over() || ply >= S.maxPly) continue; const inC = inside || !!cur?.inCourse, theory = cur?.kids || [];
    if (ours) { // Twoje ruchy: każdy ruch teorii; poza teorią jeden ruch (silnik, a z bliskich ocen najczęściej grany).
      let picks = theory.map(k => ({ san: k.san, kid: k, src: k.src }));
      if (!picks.length) { if (!inC || ply >= S.autoPly || node.auto >= S.ownAuto) continue; const lines = await E.go(node.f, 14, 3); if (!lines.length) continue; let pick = sanOf(node.f, lines[0].pv[0]); const data = await explorer(node.f);
        if (data) { const near = lines.filter(l => score(lines[0], turn) - score(l, turn) <= 30).map(l => sanOf(node.f, l.pv[0])), pop = s => data.moves.find(m => m.san === s)?.n || 0; pick = near.sort((a, b) => pop(b) - pop(a))[0] || pick; } picks = [{ san: pick, kid: null, src: "silnik" }]; }
      const best = (await E.go(node.f, 14, 1))[0]; if (!best) continue;
      for (const p of picks) { const c2 = new Chess(node.f), mv = c2.move(p.san); if (!mv) { warn.push(`${K.id}/${side}: nielegalny ruch ${p.san}`); continue; } const e = (await E.go(c2.fen(), 13, 1))[0] || best;
        const n = add({ p: node.i, s: mv.san, u: uciOf(mv), f: c2.fen(), t: "o", e: ev(e), d: Math.max(0, Math.round(score(best, turn) - score(e, turn))), src: p.src, w: p.kid?.w, auto: p.kid ? 0 : (node.auto || 0) + 1 });
        if (p.kid?.n) { n.n = p.kid.n; n.eco = p.kid.eco; } await threat(n, E); queue.push({ node: n, cur: p.kid, reach, ply: ply + 1, inside: inC }); }
      continue; }
    // Ruchy przeciwnika: baza Lichess (od wejścia w kurs), ruchy teorii, a bez danych najlepsze ruchy silnika.
    const data = inC ? await explorer(node.f) : null, best = await E.go(node.f, 14, 3), cand = new Map(), tot = data?.n || 0; if (!best.length) continue;
    if (data && tot >= S.minGames) for (const m of data.moves) { const q = 100 * m.n / tot; if (q >= S.minShareMistake) cand.set(m.san, { q, g: m.n, wr: [m.w, m.d, m.b].map(x => Math.round(100 * x / Math.max(1, m.n))) }); }
    for (const k of theory) if (!cand.has(k.san)) cand.set(k.san, { kid: true });
    if (inC && (!data || tot < S.minGames)) for (const l of best) { const s = sanOf(node.f, l.pv[0]); if (!cand.has(s) && score(best[0], turn) - score(l, turn) <= 50 && cand.size < 3 && reach > 0.08) cand.set(s, { engine: true }); }
    const sorted = [...cand].sort((a, b) => (b[1].q ?? (b[1].kid ? 30 : 1)) - (a[1].q ?? (a[1].kid ? 30 : 1)));
    for (const [san, v] of sorted) { const kid = theory.find(k => k.san === san), c2 = new Chess(node.f), mv = c2.move(san); if (!mv) continue; const e = (await E.go(c2.fen(), 13, 1))[0]; if (!e) continue;
      const drop = score(best[0], turn) - score(e, turn), share = v.q ?? null, mistake = !kid && share != null && share >= S.minShareMistake && drop >= S.mistakeCp && Math.abs(score(best[0], turn)) < 400;
      if (!kid && !mistake && share != null && share < S.minShare) continue; const nr = reach * (share != null ? share / 100 : kid ? 0.35 : 0.15); if (!kid && !mistake && nr < S.minReach) continue;
      const n = add({ p: node.i, s: mv.san, u: uciOf(mv), f: c2.fen(), t: mistake ? "b" : "r", q: share != null ? +share.toFixed(1) : undefined, g: v.g, wr: v.wr, e: ev(e), d: Math.max(0, Math.round(drop)), src: v.engine ? "silnik" : kid ? kid.src : "baza", w: kid?.w });
      if (kid?.n) { n.n = kid.n; n.eco = kid.eco; }
      if (mistake) { const pl = (await E.go(c2.fen(), 16, 1))[0]; let f = c2.fen(), par = n; const line = (pl?.pv || []).slice(0, pl?.m != null && Math.abs(pl.m) <= 3 ? Math.abs(pl.m) * 2 - 1 : 5);
        for (let k = 0; k < line.length; k++) { const cc = new Chess(f), m2 = cc.move(toMove(line[k])); if (!m2) break; par = add({ p: par.i, s: m2.san, u: line[k], f: cc.fen(), t: k % 2 ? "kr" : "ko", e: ev(pl) }); f = cc.fen(); }
        n.bl = bilans(c2.fen(), line, side); n.mat = pl?.m != null && score(pl, side) > 0; continue; }
      await threat(n, E); queue.push({ node: n, cur: kid, reach: nr, ply: ply + 1, inside: inC }); } }
  return { nodes, warn, T }; }
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
function bilans(fen, pv, side) { const c = new Chess(fen), g = [], l = []; for (const u of pv) { const turn = c.turn(), m = c.move(toMove(u)); if (!m) break; const lk = x => (x === "n" ? "b" : x); if (m.captured) (turn === side ? g : l).push(lk(m.captured)); }
  for (const t of [...g]) { const k = l.indexOf(t); if (k >= 0) { l.splice(k, 1); g.splice(g.indexOf(t), 1); } } return { g, l, net: g.reduce((s, t) => s + VAL[t], 0) - l.reduce((s, t) => s + VAL[t], 0) }; }
async function threat(n, E) { const c = new Chess(n.f); if (c.in_check() || c.game_over()) return; const p = n.f.split(" "); p[1] = p[1] === "w" ? "b" : "w"; p[3] = "-"; const nul = p.join(" "), side = p[1], t = new Chess(nul); if (!t.moves().length || t.in_check()) return;
  const l = (await E.go(nul, 10, 1))[0]; if (!l || score(l, side) - score(n.e, side) < 90) return; const m = t.move(toMove(l.pv[0])); if (!m) return; const net = bilans(nul, l.pv.slice(0, 3), side).net, mate = l.m != null && score(l, side) > 0;
  if ((mate || net >= 1) && /[x+#]/.test(m.san)) n.th = { s: m.san, zysk: net, mat: mate }; }

// ---------- Teksty ----------
const COL = { w: "białe", b: "czarne" }, cap = s => s[0].toUpperCase() + s.slice(1);
const ACC = { q: ["hetmana", "hetmany"], r: ["wieżę", "wieże"], b: ["lekką figurę", "lekkie figury"], p: ["pionka", "pionki"] }, NUM = { 2: "dwa", 3: "trzy", 4: "cztery" }, NUMF = { 2: "dwie", 3: "trzy", 4: "cztery" };
const lista = a => { const c = {}; for (const t of a) c[t] = (c[t] || 0) + 1; const o = ["q", "r", "b", "p"].filter(k => c[k]).map(k => c[k] === 1 ? ACC[k][0] : `${(k === "r" || k === "b" ? NUMF : NUM)[c[k]] || c[k]} ${c[k] >= 5 && k === "p" ? "pionków" : ACC[k][1]}`); return o.length > 1 ? o.slice(0, -1).join(", ") + " i " + o.at(-1) : o[0] || ""; };
function texts(nodes, side) { for (const n of nodes) { if (n.p < 0) continue; const par = nodes[n.p], f = OPIS.fakty(par.f, n.s), who = COL[par.f.split(" ")[1]];
    const thr = n.th ? (n.th.mat ? `${cap(who)} grożą matem po ${n.th.s}.` : `${cap(who)} grożą ${n.th.s}.`) : "", dub = n.d >= 150 && n.t !== "b" ? ` Silnik ocenia ten ruch jako wątpliwy (${OPIS.ocena(n.e)}).` : "";
    if (n.t === "o") n.a = [f.slice(0, 2).join(" "), thr].filter(Boolean).join(" ") + dub;
    else if (n.t === "r") n.a = [OPIS.czestosc(n) ? cap(OPIS.czestosc(n)) + "." : "", f.slice(0, 1).join(" "), thr].filter(Boolean).join(" ") + dub;
    else if (n.t === "b") { n.a = [`Typowy błąd${n.q != null ? ` (${Math.round(n.q)}% partii klubowych)` : ""}.`, f.slice(0, 1).join(" ")].filter(Boolean).join(" "); n.kara = n.mat ? "Ta linia prowadzi do mata." : n.bl.net >= 2 ? `Po tej linii wygrywasz ${lista(n.bl.g)}${n.bl.l.length ? " za " + lista(n.bl.l) : ""}.` : `Po tej linii masz wyraźną przewagę (${OPIS.ocena(n.e)}).`; }
    else if (n.t === "ko" || n.t === "kr") n.a = f.slice(0, 1).join(" "); } }

// ---------- Uruchomienie: kolejka kursów (najpierw ważne), każdy kurs białymi i czarnymi, zapis po każdym drzewie ----------
const OUT = "debiuty/glebokie"; fs.mkdirSync(OUT, { recursive: true }); const IDX = `${OUT}/index.json`, index = fs.existsSync(IDX) ? JSON.parse(fs.readFileSync(IDX, "utf8")) : {};
const PRI = (process.env.PRIORYTET || "").split(",").filter(Boolean), order = [...CFG.kursy.filter(k => k.typ !== "pulapki")].sort((a, b) => ((PRI.indexOf(a.id) + 1 || 999) - (PRI.indexOf(b.id) + 1 || 999)));
const jobs = order.filter(k => !only.length || only.includes(k.id)).flatMap(k => ["w", "b"].map(side => ({ K: k, side }))).filter(j => only.length || index[j.K.id + "-" + j.side]?.v !== VERSION || !TOKEN || index[j.K.id + "-" + j.side]?.dane !== "lichess");
console.log(`Do zbudowania: ${jobs.length} drzew. Baza Lichess: ${TOKEN ? "tak" : "nie"}.`);
const engines = Array.from({ length: WORKERS }, engine); let stop = false;
await Promise.all(engines.map(async E => { for (let j; !stop && (j = jobs.shift());) { if (LIMIT && Date.now() - T0 > LIMIT) { stop = true; break; } const t0 = Date.now(), { K, side } = j;
  try { const r = await build(K, side, E); texts(r.nodes, side); const out = { id: K.id, tytul: K.tytul, grupa: K.grupa, side, intro: K.intro, idee: K.idee, typ: "debiut", gl: true, dane: TOKEN ? "lichess" : "teoria", zbudowano: new Date().toISOString().slice(0, 10),
      n: r.nodes.map(n => { const o = { p: n.p, s: n.s, u: n.u, f: n.f, t: n.t }; for (const k of ["e", "d", "q", "g", "wr", "w", "n", "eco", "th", "a", "kara", "src"]) if (n[k] != null && n[k] !== "") o[k] = n[k]; return o; }) };
    fs.writeFileSync(`${OUT}/${K.id}-${side}.json`, JSON.stringify(out)); index[K.id + "-" + side] = { v: VERSION, dane: out.dane, pozycje: r.nodes.length, ruchy: r.nodes.filter(n => n.t === "o").length, bledy: r.nodes.filter(n => n.t === "b").length };
    fs.writeFileSync(IDX, JSON.stringify(index)); saveCache(); console.log(`${K.id} ${side === "w" ? "białymi" : "czarnymi"}: ${r.nodes.length} pozycji, ${index[K.id + "-" + side].ruchy} Twoich ruchów, ${index[K.id + "-" + side].bledy} typowych błędów, ${Math.round((Date.now() - t0) / 1000)} s`); for (const w of r.warn.slice(0, 5)) console.log("  UWAGA", w); }
  catch (e) { console.log(`${K.id}/${side}: błąd ${e.message}`); } } }));
saveCache(); engines.forEach(e => e.quit()); console.log(stop ? "Limit czasu: reszta w następnym przebiegu." : "Gotowe."); process.exit(0);
