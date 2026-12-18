// Buduje drzewa repertuaru: ruchy z kursu (PGN z komentarzami), odpowiedzi przeciwnika z bazy Lichess (gracze 1400–1800)
// i mistrzów, typowe błędy z karą, oceny i groźby ze Stockfisha, nazwy wariantów z lichess-org/chess-openings.
// Bez tokenu Lichess działa w trybie teorii: odpowiedzi przeciwnika z kursu i z najlepszych ruchów silnika.
// Uruchamia: node narzedzia/drzewa.mjs [id...]   Zmienne: LICHESS_TOKEN, STOCKFISH, OPENINGS_DIR, CACHE
import fs from "fs"; import vm from "vm"; import { spawn } from "child_process"; import { createRequire } from "module";
const require = createRequire(import.meta.url); globalThis.Chess = require("chess.js").Chess;
vm.runInThisContext(fs.readFileSync("opis.js", "utf8") + ";globalThis.OPIS = OPIS;");
const TOKEN = process.env.LICHESS_TOKEN || "", SF = process.env.STOCKFISH || "/usr/games/stockfish", ODIR = process.env.OPENINGS_DIR || "chess-openings", CACHE = process.env.CACHE || "narzedzia/.cache-explorer.json";
const CFG = JSON.parse(fs.readFileSync("narzedzia/repertuary.json", "utf8")), only = process.argv.slice(2);
const cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {}, sleep = t => new Promise(r => setTimeout(r, t));
const epd = fen => fen.split(" ").slice(0, 4).join(" ");

// ---------- Stockfish (UCI) ----------
const sf = spawn(SF); let buf = "", wait = null; sf.stdout.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); wait?.(l); } });
const send = s => sf.stdin.write(s + "\n"); const until = (pred, each) => new Promise(r => { wait = l => { each?.(l); if (pred(l)) { wait = null; r(l); } }; });
send("uci"); await until(l => l === "uciok"); send("setoption name Threads value 2"); send("setoption name Hash value 128"); send("isready"); await until(l => l === "readyok");
// Ocena z punktu widzenia białych: {cp} albo {m}; lines: [{cp|m, pv:[uci]}].
async function analyse(fen, ms = 400, multipv = 1) { const side = fen.split(" ")[1], lines = []; send(`setoption name MultiPV value ${multipv}`); send(`position fen ${fen}`); send(`go movetime ${ms}`);
  await until(l => l.startsWith("bestmove"), l => { const m = l.match(/ multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)$/); if (m && / depth \d+/.test(l)) { const k = +m[1] - 1, v = +m[3] * (side === "w" ? 1 : -1); lines[k] = m[2] === "cp" ? { cp: v, pv: m[4].split(" ") } : { m: v, pv: m[4].split(" ") }; } });
  return lines.filter(Boolean); }
const score = (e, side) => e.m != null ? (e.m > 0 ? 1 : -1) * (100000 - Math.abs(e.m) * 100) * (side === "w" ? 1 : -1) : e.cp * (side === "w" ? 1 : -1); // z punktu widzenia strony side
const ev = e => e.m != null ? { m: e.m } : { cp: e.cp };

// ---------- Lichess explorer ----------
async function explorer(kind, fen) { if (!TOKEN) return null; const key = kind + "|" + epd(fen); if (cache[key]) return cache[key];
  const url = kind === "masters" ? `https://explorer.lichess.ovh/masters?fen=${encodeURIComponent(fen)}&moves=15&topGames=0` : `https://explorer.lichess.ovh/lichess?variant=standard&speeds=blitz,rapid,classical&ratings=1400,1600,1800&fen=${encodeURIComponent(fen)}&moves=15&topGames=0&recentGames=0`;
  for (let k = 0; k < 6; k++) { const r = await fetch(url, { headers: { Authorization: `Bearer ${TOKEN}`, "User-Agent": "szachy-drzewa (github.com/maciekbogdalski/szachy)" } }); if (r.status === 429) { console.log("explorer 429, czekam 60 s"); await sleep(60000); continue; } if (!r.ok) { console.log("explorer", r.status); return null; }
    const j = await r.json(), out = { n: j.white + j.draws + j.black, w: j.white, d: j.draws, b: j.black, moves: j.moves.map(m => ({ san: m.san, uci: m.uci, n: m.white + m.draws + m.black, w: m.white, d: m.draws, b: m.black })) }; cache[key] = out; await sleep(350); return out; }
  return null; }

// ---------- Nazwy wariantów ----------
const NAMES = {}; for (const f of "abcde") { if (!fs.existsSync(`${ODIR}/${f}.tsv`)) continue; for (const line of fs.readFileSync(`${ODIR}/${f}.tsv`, "utf8").split("\n").slice(1)) { const [eco, name, pgn] = line.split("\t"); if (!pgn) continue; const c = new Chess(); for (const t of pgn.replace(/\d+\.\s*/g, "").split(/\s+/)) if (t) c.move(t); NAMES[epd(c.fen())] = { eco, name }; } }

// ---------- PGN kursu z wariantami ----------
// Zwraca drzewo {san, c (komentarz), plan, nag, kids:[...]} od pozycji początkowej.
function parsePgn(txt) { txt = txt.replace(/\[[A-Z]\w*\s+"[^"]*"\]/g, ""); const root = { kids: [] }, stack = []; let cur = root, last = null, i = 0;
  const note = c => { const plan = c.match(/\[%plan ([^\]]+)\]/); const t = last || cur; if (plan) { t.plan = plan[1].trim(); c = c.replace(plan[0], "").trim(); } if (c) t.c = t.c ? t.c + " " + c : c; };
  while (i < txt.length) { const ch = txt[i];
    if (/\s/.test(ch)) { i++; continue; }
    if (ch === "{") { const j = txt.indexOf("}", i); note(txt.slice(i + 1, j).trim()); i = j + 1; continue; }
    if (ch === "(") { stack.push([cur, last]); cur = last.parent; last = null; i++; continue; }
    if (ch === ")") { [cur, last] = stack.pop(); i++; continue; }
    const tok = txt.slice(i).match(/^[^\s(){}]+/)[0]; i += tok.length;
    if (/^\d+\.+$/.test(tok) || /^(1-0|0-1|1\/2-1\/2|\*)$/.test(tok)) continue;
    const t2 = tok.replace(/^\d+\.+/, ""); if (!t2) continue;
    if (/^\$\d+$/.test(t2) || /^[!?]+$/.test(t2)) { if (last) last.nag = { $1: "!", $2: "?", $3: "!!", $4: "??", $5: "!?", $6: "?!" }[t2] || t2; continue; }
    const mm = t2.match(/^(.*?)([!?]+)?$/), node = { san: mm[1], nag: mm[2], kids: [], parent: cur }; cur.kids.push(node); last = node; cur = node; }
  return root; }
const bad = k => /^\?/.test(k?.nag || "");

// ---------- Budowa drzewa ----------
const SETTINGS = { minShare: 5, minShareMistake: 1.5, minGames: 60, minReach: 0.025, mistakeCp: 110, maxPly: 26, autoPly: 20 };
async function build(R) { const FORCED = (R.root || "").split(/\s+/).filter(Boolean); const pgnRoot = parsePgn(fs.readFileSync(`narzedzia/repertuary/${R.pgn}`, "utf8")), nodes = [], warn = []; let made = 0;
  const add = n => { n.i = nodes.length; nodes.push(n); return n; };
  const root = add({ p: -1, f: new Chess().fen(), k: "start" });
  async function expand(node, cur, reach, ply, auto) { const c = new Chess(node.f), turn = c.turn(), ours = turn === R.side; if (c.game_over() || ply >= (auto ? SETTINGS.autoPly : SETTINGS.maxPly) || nodes.length > 1400) return;
    const name = NAMES[epd(node.f)]; if (name && node.i) node.n = name.name, node.eco = name.eco;
    if (ours) { const kid = cur?.kids.find(k => !bad(k)); let san = FORCED[ply] || kid?.san, from = "kurs";
      const lines = await analyse(node.f, 500, 3); if (!lines.length) return; const best = lines[0], bestSan = sanOf(node.f, best.pv[0]);
      if (!san) { if (cur && !cur.kids.length && ply > 14) return; const data = await explorer("lichess", node.f), mst = await explorer("masters", node.f); let pick = bestSan;
        if (data) { const near = lines.filter(l => score(best, turn) - score(l, turn) <= 30).map(l => sanOf(node.f, l.pv[0])), pop = s => (data.moves.find(m => m.san === s)?.n || 0) + 3 * (mst?.moves.find(m => m.san === s)?.n || 0); pick = near.sort((a, b) => pop(b) - pop(a))[0] || bestSan; }
        san = pick; from = "silnik"; }
      const mv = new Chess(node.f).move(san); if (!mv) { warn.push(`${R.id}: nielegalny ruch ${san} po ${node.f}`); return; }
      const after = new Chess(node.f); after.move(san); const e = (await analyse(after.fen(), 350, 1))[0]; const drop = score(best, turn) - score(e, turn);
      if (from === "kurs" && drop > 70) warn.push(`${R.id}: ruch kursu ${san} traci ${drop} cp (lepszy ${bestSan}) w ${node.f}`);
      const n = add({ p: node.i, s: san, u: mv.from + mv.to + (mv.promotion || ""), f: after.fen(), t: "o", e: ev(e), d: Math.max(0, Math.round(drop)), src: from, c: kid?.c, plan: kid?.plan });
      // Ruchy kursu oznaczone ? to pułapki do omijania po naszej stronie: zapisujemy je jako ostrzeżenia.
      for (const bk of (cur?.kids || []).filter(bad)) { const b = new Chess(node.f).move(bk.san); if (b) { const bc = new Chess(node.f); bc.move(bk.san); const be = (await analyse(bc.fen(), 400, 1))[0]; add({ p: node.i, s: bk.san, u: b.from + b.to, f: bc.fen(), t: "x", e: ev(be), d: Math.round(score(best, turn) - score(be, turn)), c: bk.c, refute: (be.pv || []).slice(0, 4).map((u, k2) => sanOfLine(bc.fen(), be.pv, k2)).filter(Boolean) }); } }
      await threat(n); made++; return expand(n, kid, reach, ply + 1, auto || from !== "kurs"); }
    // Ruch przeciwnika: dane z bazy (klub + mistrzowie), ruchy z kursu i najlepsze ruchy silnika.
    const data = await explorer("lichess", node.f), mst = await explorer("masters", node.f), best = (await analyse(node.f, 600, 3)), cand = new Map();
    const tot = data?.n || 0, mtot = mst ? mst.n : 0;
    if (data && tot >= SETTINGS.minGames) for (const m of data.moves) { const q = 100 * m.n / tot; if (q >= SETTINGS.minShareMistake) cand.set(m.san, { q, g: m.n, wr: [m.w, m.d, m.b].map(x => Math.round(100 * x / Math.max(1, m.n))) }); }
    for (const k of cur?.kids || []) if (!cand.has(k.san)) cand.set(k.san, {});
    if (!data || tot < SETTINGS.minGames) for (const l of best) { const s = sanOf(node.f, l.pv[0]); if (!cand.has(s) && score(best[0], turn) - score(l, turn) <= 60 && cand.size < 4 && reach > 0.1) cand.set(s, { engine: true }); }
    if (FORCED[ply]) { const v = cand.get(FORCED[ply]) || {}; cand.clear(); cand.set(FORCED[ply], v); }
    if (mst) for (const [s, v] of cand) { const m = mst.moves.find(x => x.san === s); if (m && mtot) v.qm = 100 * m.n / mtot; }
    for (const [san, v] of [...cand].sort((a, b) => (b[1].q ?? (b[1].engine ? 0 : 50)) - (a[1].q ?? (a[1].engine ? 0 : 50)))) { const kid = cur?.kids.find(k => k.san === san), c2 = new Chess(node.f), mv = c2.move(san); if (!mv) { warn.push(`${R.id}: nielegalny ruch ${san} w ${node.f} (ply ${ply})`); continue; }
      const e = (await analyse(c2.fen(), 350, 1))[0]; if (!e) continue; const drop = score(best[0], turn) - score(e, turn), share = v.q ?? null;
      const mistake = (drop >= SETTINGS.mistakeCp && (share == null ? bad(kid) : share >= SETTINGS.minShareMistake)) || (bad(kid) && drop >= 40);
      if (!kid && !mistake && share != null && share < SETTINGS.minShare) continue;
      const nr = reach * (share != null ? share / 100 : (kid ? 0.3 : 0.15)); if (!kid && !mistake && nr < SETTINGS.minReach) continue;
      const n = add({ p: node.i, s: san, u: mv.from + mv.to + (mv.promotion || ""), f: c2.fen(), t: mistake ? "b" : "r", q: share != null ? +share.toFixed(1) : undefined, qm: v.qm != null ? +v.qm.toFixed(1) : undefined, g: v.g, wr: v.wr, e: ev(e), d: Math.max(0, Math.round(drop)), c: kid?.c, plan: kid?.plan, src: v.engine ? "silnik" : kid ? "kurs" : "baza" });
      await threat(n);
      if (mistake) { // Kara: najlepsza odpowiedź i dalsza linia silnika (do 5 półruchów), ze zdaniem o bilansie materiału.
        const pl = (await analyse(c2.fen(), 900, 1))[0]; let f = c2.fen(), par = n; const line = []; { let k = kid, cc = new Chess(c2.fen()); while (k?.kids?.length && line.length < 6) { const nx = k.kids.find(x => !bad(x)) || k.kids[0], m3 = cc.move(nx.san); if (!m3) break; line.push(m3.from + m3.to + (m3.promotion || "")); k = nx; } } if (!line.length) line.push(...pl.pv.slice(0, 5));
        for (let k = 0; k < line.length; k++) { const cc = new Chess(f), m2 = cc.move({ from: line[k].slice(0, 2), to: line[k].slice(2, 4), promotion: line[k][4] }); if (!m2) break; par = add({ p: par.i, s: m2.san, u: line[k], f: cc.fen(), t: k % 2 ? "kr" : "ko", e: ev(pl) }); f = cc.fen(); }
        { let k = kid, q2 = n; for (let j = 0; j < line.length && k?.kids?.length; j++) { k = k.kids.find(x => !bad(x)) || k.kids[0]; q2 = nodes.find(z => z.p === q2.i && z.s === k.san); if (!q2) break; if (k.c) q2.c = k.c; if (k.plan) q2.plan = k.plan; } }
        n.zysk = swing(c2.fen(), line, R.side); made++; continue; }
      made++; await expand(n, kid, nr, ply + 1, auto || !kid); } }
  await expand(root, pgnRoot, 1, 0, false);
  return { nodes, warn, made }; }
function sanOf(fen, uci) { const c = new Chess(fen), m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return m?.san; }
function sanOfLine(fen, pv, k) { const c = new Chess(fen); for (let i = 0; i < k; i++) if (!c.move({ from: pv[i].slice(0, 2), to: pv[i].slice(2, 4), promotion: pv[i][4] })) return null; return sanOf(c.fen(), pv[k]); }
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, mat = (c, side) => c.board().flat().reduce((s, x) => s + (x ? (x.color === side ? 1 : -1) * VAL[x.type] : 0), 0);
function swing(fen, pv, side) { const c = new Chess(fen), a = mat(c, side); for (const u of pv) if (!c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) break; return mat(c, side) - a; }
// Groźba: co strona, która właśnie zagrała, zrobiłaby, gdyby mogła ruszyć się jeszcze raz (ruch zerowy).
async function threat(n) { const c = new Chess(n.f); if (c.in_check() || c.game_over()) return; const p = n.f.split(" "); p[1] = p[1] === "w" ? "b" : "w"; p[3] = "-"; const nul = p.join(" "), side = p[1]; const t = new Chess(nul); if (!t.moves().length || t.in_check()) return;
  const now = score(n.e, side), l = (await analyse(nul, 250, 1))[0]; if (!l) return; const gain = score(l, side) - now; if (gain < 90) return; const san = sanOf(nul, l.pv[0]), sw = swing(nul, l.pv.slice(0, 4), side), mate = l.m != null && score(l, side) > 0;
  // Groźba to tylko ruch wymuszający (bicie, szach albo mat), który coś wygrywa; ucieczka zagrożonej figury nią nie jest.
  if ((mate || sw >= 1) && /[x+#]/.test(san)) n.th = { s: san, zysk: sw, mat: mate }; }

// ---------- Teksty ----------
const COL = { w: "białe", b: "czarne" }, lost = d => { const o = []; for (const [v, one, two] of [[9, "hetmana", "dwa hetmany"], [5, "wieżę", "dwie wieże"], [3, "lekką figurę", "dwie lekkie figury"], [1, "pionka", "dwa pionki"]]) { const k = Math.floor(d / v); if (k) { o.push(k === 1 ? one : k === 2 ? two : `${k} × ${one}`); d -= k * v; } } return o.length > 1 ? o.slice(0, -1).join(", ") + " i " + o.at(-1) : o[0]; };
function texts(nodes, R) { const by = nodes; for (const n of nodes) { if (n.p < 0) continue; const par = by[n.p], f = OPIS.fakty(par.f, n.s), who = COL[par.f.split(" ")[1]];
    const thr = n.th ? (n.th.mat ? `Grozi mat po ${n.th.s}.` : n.th.zysk >= 1 ? `Grozi ${n.th.s} z wygraniem materiału (${lost(n.th.zysk)}).` : `Grozi ${n.th.s}.`) : "";
    if (n.t === "o") n.a = [f.slice(0, 2).join(" "), thr].filter(Boolean).join(" ");
    else if (n.t === "r") n.a = [OPIS.czestosc(n) ? OPIS.czestosc(n)[0].toUpperCase() + OPIS.czestosc(n).slice(1) + "." : "", f.slice(0, 1).join(" "), thr ? (thr.replace(/^Grozi/, `${who[0].toUpperCase() + who.slice(1)} grożą`)) : ""].filter(Boolean).join(" ");
    else if (n.t === "b") n.a = [`Typowy błąd${n.q != null ? ` (${Math.round(n.q)}% partii klubowych)` : ""}.`, f.slice(0, 1).join(" ")].filter(Boolean).join(" "), n.kara = n.zysk >= 1 ? `Po tej linii wygrywasz ${lost(n.zysk)}.` : `Po tej linii masz wyraźną przewagę (${OPIS.ocena(n.e)}).`;
    else if (n.t === "x") n.a = `Pułapka do omijania: ten ruch traci przewagę (${OPIS.ocena(n.e)}).`; } }

// ---------- Uruchomienie ----------
fs.mkdirSync("debiuty", { recursive: true }); const index = fs.existsSync("debiuty/index.json") ? JSON.parse(fs.readFileSync("debiuty/index.json", "utf8")) : [];
for (const R of CFG.filter(r => !only.length || only.includes(r.id))) { const t0 = Date.now(); const { nodes, warn } = await build(R); texts(nodes, R);
  const out = { id: R.id, tytul: R.tytul, pod: R.pod, side: R.side, dla: R.dla, intro: R.intro, kolor: R.kolor, dane: TOKEN ? "lichess" : "teoria", zbudowano: new Date().toISOString().slice(0, 10),
    n: nodes.map(n => { const o = { ...n }; delete o.zysk; delete o.i; return o; }) };
  fs.writeFileSync(`debiuty/${R.id}.json`, JSON.stringify(out)); const i = index.findIndex(x => x.id === R.id), meta = { id: R.id, tytul: R.tytul, pod: R.pod, side: R.side, dla: R.dla, kolor: R.kolor, ruchy: nodes.filter(n => n.t === "o").length, linie: nodes.filter(n => n.t !== "start" && !nodes.some(m => m.p === nodes.indexOf(n) && ["o", "r"].includes(m.t)) && ["o", "r"].includes(n.t)).length, bledy: nodes.filter(n => n.t === "b").length, dane: out.dane };
  if (i >= 0) index[i] = meta; else index.push(meta); console.log(`${R.id}: ${nodes.length} pozycji, ${meta.ruchy} Twoich ruchów, ${meta.bledy} typowych błędów, ${Math.round((Date.now() - t0) / 1000)} s`); for (const w of warn) console.log("  UWAGA", w);
  fs.writeFileSync("debiuty/index.json", JSON.stringify(index, null, 1)); fs.writeFileSync(CACHE, JSON.stringify(cache)); }
send("quit"); process.exit(0);
