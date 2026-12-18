// Biblioteka debiutów: drzewo teorii dla KAŻDEGO debiutu z bazy nazwanych wariantów lichess-org/chess-openings
// (ok. 3,9 tys. linii, ECO A–E), ruchy obu stron, przedłużenie linii silnikiem, kuszące błędy z karą i ocena Stockfisha.
// Pułapki z narzedzia/pulapki.json są sprawdzane silnikiem: pułapka, której Stockfish nie potwierdzi, nie wchodzi.
// Uruchamia: node narzedzia/biblioteka.mjs [id...]   Zmienne: STOCKFISH, OPENINGS_DIR, SFCACHE, WORKERS
import fs from "fs"; import vm from "vm"; import { spawn } from "child_process"; import { createRequire } from "module";
const require = createRequire(import.meta.url); globalThis.Chess = require("chess.js").Chess;
vm.runInThisContext(fs.readFileSync("opis.js", "utf8") + ";globalThis.OPIS = OPIS;");
const SF = process.env.STOCKFISH || "/usr/games/stockfish", ODIR = process.env.OPENINGS_DIR || "chess-openings", CACHE = process.env.SFCACHE || "narzedzia/.cache-sf.json", WORKERS = +(process.env.WORKERS || 2);
const CFG = JSON.parse(fs.readFileSync("narzedzia/biblioteka.json", "utf8")), only = process.argv.slice(2).filter(a => !a.startsWith("--")), FLAGS = process.argv.slice(2).filter(a => a.startsWith("--"));
const epd = fen => fen.split(" ").slice(0, 4).join(" "), cache = fs.existsSync(CACHE) ? JSON.parse(fs.readFileSync(CACHE, "utf8")) : {};
let dirty = 0; const saveCache = () => { if (dirty) { fs.writeFileSync(CACHE + ".tmp", JSON.stringify(cache)); fs.renameSync(CACHE + ".tmp", CACHE); dirty = 0; } };
const D = { best: 16, moves: 13, threat: 10, punish: 18 }, S = { mistakeCp: 200, mistakePly: 20, extTo: 16, extMin: 2, extMax: 6, decided: 400, maxMistakes: 40 };

// ---------- Stockfish: pula silników, każdy kurs ma swój ----------
function engine() { const p = spawn(SF); let buf = "", wait = null; p.stdout.on("data", d => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); wait?.(l); } });
  const send = s => p.stdin.write(s + "\n"), until = (pred, each) => new Promise(r => { wait = l => { each?.(l); if (pred(l)) { wait = null; r(l); } }; });
  let q = Promise.resolve(); const lock = fn => (q = q.then(fn, fn));
  const ready = (async () => { send("uci"); await until(l => l === "uciok"); send("setoption name Threads value 1"); send("setoption name Hash value 64"); send("isready"); await until(l => l === "readyok"); })();
  // Wynik z punktu widzenia białych: {cp} albo {m}; dla searchmoves osobno każdy ruch (MultiPV = liczba ruchów).
  const go = (fen, depth, mpv, moves) => lock(async () => { await ready; const side = fen.split(" ")[1], lines = [];
    send(`setoption name MultiPV value ${mpv}`); send(`position fen ${fen}`); send(`go depth ${depth}${moves ? " searchmoves " + moves.join(" ") : ""}`);
    await until(l => l.startsWith("bestmove"), l => { const m = l.match(/ depth (\d+) .*?multipv (\d+) .*?score (cp|mate) (-?\d+).*? pv (.+)$/); if (m && !/ (lowerbound|upperbound) /.test(l)) { const v = +m[4] * (side === "w" ? 1 : -1); lines[+m[2] - 1] = m[3] === "cp" ? { cp: v, pv: m[5].split(" ") } : { m: v, pv: m[5].split(" ") }; } });
    return lines.filter(Boolean); });
  return { go, quit: () => send("quit") }; }
async function cached(E, kind, fen, depth, mpv, moves) { const key = `${kind}|${epd(fen)}|${depth}|${moves ? [...moves].sort().join(",") : mpv}`; if (cache[key]) return cache[key]; const r = await E.go(fen, depth, mpv, moves); cache[key] = r; if (++dirty % 200 === 0) saveCache(); return r; }
const pov = (e, side) => e == null ? -1e6 : e.m != null ? (e.m > 0 ? 1 : -1) * (100000 - Math.abs(e.m) * 100) * (side === "w" ? 1 : -1) : e.cp * (side === "w" ? 1 : -1);
const ev = e => e.m != null ? { m: e.m } : { cp: e.cp };
const uciOf = m => m.from + m.to + (m.promotion || ""), toMove = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, mat = (c, side) => c.board().flat().reduce((s, x) => s + (x ? (x.color === side ? 1 : -1) * VAL[x.type] : 0), 0);
// Bilans materiału linii z punktu widzenia strony side: zdobyte i stracone figury (równe się znoszą).
function bilans(fen, pv, side) { const c = new Chess(fen), g = [], l = []; for (const u of pv) { const turn = c.turn(), m = c.move(toMove(u)); if (!m) break; const lk = x => (x === "n" ? "b" : x); if (m.captured) (turn === side ? g : l).push(lk(m.captured)); if (m.promotion) (turn === side ? g : l).push(lk(m.promotion)), (turn === side ? l : g).push("p"); }
  for (const t of [...g]) { const k = l.indexOf(t); if (k >= 0) { l.splice(k, 1); g.splice(g.indexOf(t), 1); } } const v = a => a.reduce((s, t) => s + VAL[t], 0); return { g, l, net: v(g) - v(l), mate: c.in_checkmate() }; }
// Linia kary: zaczyna od podanych ruchów, dokłada linię silnika, aż widać zysk albo mat, i zostawia odbicie, jeśli jest.
async function punishLine(E, after, start, punisher, before, mistakeUci) { let line = [...start]; const end = pv => { const c = new Chess(after); for (const u of pv) if (!c.move(toMove(u))) break; return c; }, net = pv => bilans(before, [mistakeUci, ...pv], punisher).net;
  for (let k = 0; k < 3 && !end(line).game_over() && net(line) < 2; k++) { const nx = (await cached(E, "b", end(line).fen(), D.best, 1))[0]; if (!nx?.pv?.length) break; let reached = false; for (const u of nx.pv.slice(0, 8)) { const c = end(line), m = c.move(toMove(u)); if (!m) break; if (reached && !m.captured) break; line = [...line, u]; if (c.in_checkmate()) break; if (net(line) >= 2) reached = true; } if (reached) break; }
  if (net(line) < 2 && !end(line).in_checkmate()) return start; return line.slice(0, Math.max(start.length, 10)); }
function swing(fen, pv, side) { const c = new Chess(fen), a = mat(c, side); for (const u of pv) if (!c.move(toMove(u))) break; return mat(c, side) - a; }

// ---------- Baza nazwanych wariantów ----------
const LINES = [], NAMES = {};
for (const f of "abcde") for (const line of fs.readFileSync(`${ODIR}/${f}.tsv`, "utf8").split("\n").slice(1)) { const [eco, name, pgn] = line.split("\t"); if (!pgn) continue; const c = new Chess(), sans = [];
  for (const t of pgn.replace(/\d+\.\s*/g, "").split(/\s+/)) if (t) { const m = c.move(t); if (!m) break; sans.push(m.san); } NAMES[epd(c.fen())] ??= { eco, name }; LINES.push({ eco, name, sans }); }
// Przydział linii do kursów: pierwszy pasujący wzorzec nazwy, potem kursy „reszta” po prefiksie ruchów.
function assign() { const out = Object.fromEntries(CFG.kursy.map(k => [k.id, []])), rest = CFG.kursy.filter(k => k.reszta != null), named = CFG.kursy.filter(k => k.wzorzec);
  for (const L of LINES) { const mv = L.sans.join(" ") + " "; let k = named.find(k => new RegExp(k.wzorzec).test(L.name)); if (!k) k = rest.filter(r => r.reszta === "" || mv.startsWith(r.reszta + " ")).sort((a, b) => b.reszta.length - a.reszta.length)[0]; if (k) out[k.id].push(L); }
  return out; }

// ---------- Budowa drzewa kursu ----------
async function build(K, lines, E) { const nodes = [], kids = [], warn = [];
  const add = n => { n.i = nodes.length; nodes.push(n); kids.push([]); if (n.p >= 0) kids[n.p].push(n.i); return n; };
  const root = add({ p: -1, f: new Chess().fen(), t: "start", w: 0, ply: 0 });
  // 1. Szkielet: wszystkie nazwane linie kursu, z liczbą linii przez każdy węzeł (waga popularności teorii).
  for (const L of lines) { let cur = root; cur.w++; for (const san of L.sans) { let nx = kids[cur.i].map(i => nodes[i]).find(n => n.s === san); if (!nx) { const c = new Chess(cur.f), m = c.move(san); nx = add({ p: cur.i, s: m.san, u: uciOf(m), f: c.fen(), t: "t", w: 0, ply: cur.ply + 1 }); } nx.w++; cur = nx; } }
  for (const n of nodes) { const nm = NAMES[epd(n.f)]; if (nm && n.i) { n.n = nm.name; n.eco = nm.eco; } }
  // 2. Oceny ruchów teorii i kuszące błędy w każdej pozycji szkieletu.
  const skeleton = nodes.filter(n => kids[n.i].length); let mistakes = 0;
  for (const P of skeleton) { const c = new Chess(P.f), side = c.turn(), legal = c.moves({ verbose: true }); if (!legal.length) continue;
    const best = (await cached(E, "b", P.f, D.best, 1))[0]; if (!best) continue; const theory = kids[P.i].map(i => nodes[i].u);
    // Kandydaci na błąd: bicia i szachy spoza teorii (to, co kusi gracza klubowego), najcenniejsze bicia pierwsze.
    const open = P.ply <= S.mistakePly && Math.abs(pov(best, "w")) < 300, back = side === "w" ? "1" : "8";
    const cand = open ? legal.filter(m => !theory.includes(uciOf(m)) && (m.captured || m.san.includes("+"))).sort((a, b) => (VAL[b.captured] || 0) - (VAL[a.captured] || 0)).slice(0, 6) : [];
    // Naturalne ruchy rozwoju (skoczek albo goniec z pierwszej linii, roszada, pionek centralny), które przegrywają materiał po taktyce.
    if (open && P.ply <= 16) cand.push(...legal.filter(m => !theory.includes(uciOf(m)) && !m.captured && !m.san.includes("+") && ((("nb".includes(m.piece)) && m.from[1] === back && !"ah".includes(m.to[0])) || m.flags.includes("k") || (m.piece === "p" && "cdef".includes(m.to[0]) && !m.flags.includes("e")))).slice(0, 6));
    const set = [...new Set([...theory, best.pv[0], ...cand.map(uciOf)])], sc = await cached(E, "m", P.f, D.moves, set.length, set), by = Object.fromEntries(sc.map(l => [l.pv[0], l]));
    const top = Math.max(...sc.map(l => pov(l, side)));
    for (const i of kids[P.i]) { const n = nodes[i], l = by[n.u]; if (!l) { warn.push(`${K.id}: brak oceny ${n.s} po ${P.f}`); continue; } n.e = ev(l); n.d = Math.max(0, Math.round(top - pov(l, side))); }
    // Kuszący błąd: najpierw te, które tracą najwięcej; odpada zwykłe oddanie bierki (figura od razu zbita na tym samym polu).
    const bads = cand.map(m => ({ m, l: by[uciOf(m)] })).filter(x => x.l).map(x => ({ ...x, drop: top - pov(x.l, side) })).filter(x => x.drop >= S.mistakeCp).sort((a, b) => b.drop - a.drop).slice(0, 3);
    for (const worst of bads) { if (mistakes >= S.maxMistakes) break; const after = new Chess(P.f); after.move(worst.m.san); const pl = (await cached(E, "b", after.fen(), D.punish, 1))[0]; if (!pl) continue; const punisher = side === "w" ? "b" : "w";
      const line = await punishLine(E, after.fen(), pl.pv.slice(0, pl.m != null && Math.abs(pl.m) <= 4 ? Math.abs(pl.m) * 2 - 1 : 3), punisher, P.f, uciOf(worst.m)), bl = bilans(P.f, [uciOf(worst.m), ...line], punisher), mate = bl.mate || (pl.m != null && pov(pl, side) < 0);
      if (bl.net < 2 && !mate) continue; // tylko błędy z wyraźną karą: materiał albo mat
      { const r = new Chess(after.fen()).move(toMove(line[0] || "a1a1")); if (r && r.to === worst.m.to && VAL[worst.m.piece] > (VAL[worst.m.captured] || 0) && !mate) continue; }
      const b = add({ p: P.i, s: worst.m.san, u: uciOf(worst.m), f: after.fen(), t: "b", e: ev(worst.l), d: Math.round(worst.drop), ply: P.ply + 1, bl, mat: mate, strona: punisher });
      let par = b, f = after.fen(); for (const u of line) { const cc = new Chess(f), mm = cc.move(toMove(u)); if (!mm) break; par = add({ p: par.i, s: mm.san, u, f: cc.fen(), t: "k", e: ev(pl), ply: par.ply + 1 }); f = cc.fen(); } mistakes++; break; } }
  // 3. Przedłużenie liści szkieletu najlepszą linią silnika, żeby każdy wariant doszedł do grywalnego środka gry.
  for (const L of nodes.filter(n => n.t === "t" && !kids[n.i].some(k => nodes[k].t === "t"))) { const c = new Chess(L.f); if (c.game_over()) continue;
    const a = (await cached(E, "b", L.f, D.best, 1))[0]; if (!a) continue; const decided = Math.abs(pov(a, "w")) >= S.decided || a.m != null;
    const want = decided ? 2 : Math.max(S.extMin, Math.min(S.extMax, S.extTo - L.ply)); let par = L, f = L.f, pv = a.pv;
    for (let k = 0; k < want; k++) { if (!pv[k]) { const b2 = (await cached(E, "b", f, D.best, 1))[0]; if (!b2?.pv?.length) break; pv = [...pv.slice(0, k), ...b2.pv]; } const cc = new Chess(f), mm = cc.move(toMove(pv[k])); if (!mm) break;
      par = add({ p: par.i, s: mm.san, u: pv[k], f: cc.fen(), t: "e", e: ev(a), d: 0, ply: par.ply + 1 }); f = cc.fen(); if (cc.game_over()) break; } }
  // 4. Groźby: co strona, która właśnie zagrała, zrobiłaby, gdyby mogła ruszyć się jeszcze raz.
  for (const n of nodes) if (n.p >= 0 && ["t", "e"].includes(n.t) && n.e) await threat(E, n);
  return { nodes, kids, warn, mistakes }; }
async function threat(E, n) { const c = new Chess(n.f); if (c.in_check() || c.game_over()) return; const p = n.f.split(" "); p[1] = p[1] === "w" ? "b" : "w"; p[3] = "-"; const nul = p.join(" "), side = p[1]; const t = new Chess(nul); if (!t.moves().length || t.in_check()) return;
  const l = (await cached(E, "b", nul, D.threat, 1))[0]; if (!l) return; if (pov(l, side) - pov(n.e, side) < 90) return; const m = t.move(toMove(l.pv[0])); if (!m) return; const sw = bilans(nul, l.pv.slice(0, 3), side).net, mate = l.m != null && pov(l, side) > 0;
  if ((mate || sw >= 1) && /[x+#]/.test(m.san)) n.th = { s: m.san, zysk: sw, mat: mate }; }

// ---------- Pułapki: każda linia sprawdzona silnikiem ----------
async function buildTraps(list, E) { const nodes = [], kids = [], warn = [], ok = [];
  const add = n => { n.i = nodes.length; nodes.push(n); kids.push([]); if (n.p >= 0) kids[n.p].push(n.i); return n; };
  const root = add({ p: -1, f: new Chess().fen(), t: "start", w: 0, ply: 0 });
  for (const T of list) { const sans = T.ruchy.split(/\s+/).filter(Boolean), bi = T.blad; let cur = root, c = new Chess(), bad = false;
    for (let k = 0; k < bi; k++) { const m = c.move(sans[k]); if (!m) { warn.push(`${T.id}: nielegalny ruch ${sans[k]}`); bad = true; break; } }
    if (bad) continue; const before = c.fen(), side = c.turn(), mm = new Chess(before).move(sans[bi]); if (!mm) { warn.push(`${T.id}: nielegalny błąd ${sans[bi]}`); continue; }
    const best = (await cached(E, "b", before, D.punish, 1))[0], set = [...new Set([best.pv[0], uciOf(mm)])], sc = await cached(E, "m", before, D.best, set.length, set), by = Object.fromEntries(sc.map(l => [l.pv[0], l]));
    const drop = pov(by[best.pv[0]] || best, side) - pov(by[uciOf(mm)], side); const after = new Chess(before); after.move(sans[bi]);
    // Kara: zapisane ruchy pułapki, przedłużone linią Stockfisha, aż widać zysk materiału albo mat.
    const pl = (await cached(E, "b", after.fen(), D.punish, 1))[0], punisher = side === "w" ? "b" : "w"; let given = []; { const cc = new Chess(after.fen()); for (const x of sans.slice(bi + 1)) { const m = cc.move(x); if (!m) { warn.push(`${T.id}: nielegalny ruch kary ${x}`); given = []; break; } given.push(uciOf(m)); } }
    const punish = await punishLine(E, after.fen(), given.length ? given : pl.pv.slice(0, 3), punisher, before, uciOf(mm)), bl = bilans(before, [uciOf(mm), ...punish], punisher), mate = bl.mate || (pl.m != null && pov(pl, side) < 0);
    if (!(drop >= 200 || (drop >= 130 && (bl.net >= 2 || mate)))) { warn.push(`${T.id}: silnik nie potwierdza pułapki (różnica ${Math.round(drop)} cp, bilans ${bl.net})`); continue; }
    // Ruch przygotowawczy po ruchu: wspólne początki pułapek się łączą.
    c = new Chess(); for (let k = 0; k < bi; k++) { const m = c.move(sans[k]); let nx = kids[cur.i].map(i => nodes[i]).find(n => n.s === m.san && n.t === "t"); if (!nx) nx = add({ p: cur.i, s: m.san, u: uciOf(m), f: c.fen(), t: "t", w: 0, ply: k + 1 }); nx.w++; cur = nx; }
    const nm = NAMES[epd(cur.f)]; if (nm) { cur.n = nm.name; cur.eco = nm.eco; }
    // Bezpieczny ruch (dla strony, która może wpaść): najlepszy ruch silnika i dwa półruchy dalej.
    if (best.pv[0] !== uciOf(mm) && !kids[cur.i].some(i => nodes[i].u === best.pv[0])) { let par = cur, f = before; for (const u of best.pv.slice(0, 3)) { const cc = new Chess(f), m2 = cc.move(toMove(u)); if (!m2) break; par = add({ p: par.i, s: m2.san, u, f: cc.fen(), t: par === cur ? "t" : "e", e: ev(best), d: 0, ply: par.ply + 1, w: 1 }); f = cc.fen(); } }
    const b = add({ p: cur.i, s: mm.san, u: uciOf(mm), f: after.fen(), t: "b", e: ev(by[uciOf(mm)]), d: Math.round(drop), ply: cur.ply + 1, bl, mat: mate, pul: T.id, tytul: T.tytul, c: T.opis, strona: punisher });
    let par = b, f = after.fen(); for (const u of punish) { const cc = new Chess(f), m2 = cc.move(toMove(u)); if (!m2) break; par = add({ p: par.i, s: m2.san, u, f: cc.fen(), t: "k", e: ev(pl), ply: par.ply + 1 }); f = cc.fen(); }
    ok.push(T.id); }
  return { nodes, kids, warn, mistakes: ok.length, ok }; }

// ---------- Teksty (bez modelu językowego: reguły z opis.js i liczby z silnika) ----------
const COL = { w: "białe", b: "czarne" }, cap = s => s[0].toUpperCase() + s.slice(1);
const ACC2 = { q: ["hetmana", "hetmany"], r: ["wieżę", "wieże"], b: ["lekką figurę", "lekkie figury"], n: ["lekką figurę", "lekkie figury"], p: ["pionka", "pionki"] }, NUM = ["", "", "dwa", "trzy", "cztery"], NUMF = ["", "", "dwie", "trzy", "cztery"];
const lost2 = a => { const c = {}; for (const t of a) { const k = t === "n" ? "b" : t; c[k] = (c[k] || 0) + 1; } const o = ["q", "r", "b", "p"].filter(k => c[k]).map(k => c[k] === 1 ? ACC2[k][0] : `${(k === "p" ? NUM : k === "q" ? NUM : NUMF)[c[k]] || c[k]} ${c[k] >= 5 && k === "p" ? "pionków" : ACC2[k][1]}`); return o.length > 1 ? o.slice(0, -1).join(", ") + " i " + o.at(-1) : o[0] || ""; };
const lost = d => { const o = []; for (const [v, one, two] of [[9, "hetmana", "dwa hetmany"], [5, "wieżę", "dwie wieże"], [3, "lekką figurę", "dwie lekkie figury"], [1, "pionka", "dwa pionki"]]) { const k = Math.floor(d / v); if (k) { o.push(k === 1 ? one : k === 2 ? two : `${k} × ${one}`); d -= k * v; } } return o.length > 1 ? o.slice(0, -1).join(", ") + " i " + o.at(-1) : o[0]; };
function texts(nodes) { for (const n of nodes) { if (n.p < 0) continue; const par = nodes[n.p], f = OPIS.fakty(par.f, n.s), who = COL[par.f.split(" ")[1]];
    const thr = n.th ? (n.th.mat ? `${cap(who)} grożą matem po ${n.th.s}.` : `${cap(who)} grożą ${n.th.s} z wygraniem materiału (${lost(n.th.zysk)}).`) : "";
    const dub = n.t === "t" && n.d >= 150 ? ` Silnik ocenia ten ruch jako wątpliwy (${OPIS.ocena(n.e)}).` : n.t === "t" && n.d >= 70 ? " Grywalne, ale silnik woli inny ruch." : "";
    if (n.t === "t" || n.t === "e") n.a = [f.slice(0, 2).join(" "), thr].filter(Boolean).join(" ") + dub;
    else if (n.t === "b") { const pun = nodes.find(m => m.p === n.i); const mm = new Chess(par.f).move(n.s); n.a = [mm?.captured ? "Kuszące bicie, ale to błąd." : n.s.includes("+") ? "Kuszący szach, ale to błąd." : "Naturalny ruch, ale to błąd.", f.slice(0, 1).join(" "), pun ? `Kara zaczyna się od ${pun.s}.` : ""].filter(Boolean).join(" "); const last = (() => { let k = n.i, z = null; for (;;) { z = nodes.find(m => m.p === k && m.t === "k"); if (!z) break; k = z.i; } return nodes[k]; })(), lostMate = new Chess(last.f).in_checkmate(), who2 = COL[n.strona];
      n.kara = lostMate ? "Ta linia kończy się matem." : n.mat ? `${cap(who2)} mają atak prowadzący do mata.` : n.bl.net >= 2 ? `Po tej linii ${who2} wygrywają ${lost2(n.bl.g)}${n.bl.l.length ? " za " + lost2(n.bl.l) : ""}.` : `Po tej linii ${who2} mają decydującą przewagę: według silnika ${n.e.m != null ? "to wygrana" : (Math.abs(n.e.cp) / 100).toFixed(1).replace(".", ",") + " pionka"}.`; }
    else if (n.t === "k") n.a = f.slice(0, 2).join(" "); } }

// ---------- Uruchomienie ----------
const OUT = process.env.OUT || "debiuty/bib"; fs.mkdirSync(OUT, { recursive: true });
const pack = (K, r, extra = {}) => ({ id: K.id, tytul: K.tytul, grupa: K.grupa, side: K.strona, intro: K.intro, idee: K.idee, typ: K.typ || "debiut", zbudowano: new Date().toISOString().slice(0, 10), ...extra,
  n: r.nodes.map(n => { const o = { p: n.p, s: n.s, u: n.u, f: n.f, t: n.t }; for (const k of ["e", "d", "w", "n", "eco", "th", "a", "kara", "c", "pul", "tytul", "strona"]) if (n[k] != null && n[k] !== "") o[k] = n[k]; if (o.w != null && o.t !== "t") delete o.w; if (n.t === "e" || n.t === "k") delete o.e; return o; }) });
const meta = (K, r, lines) => { const N = r.nodes; return { id: K.id, tytul: K.tytul, grupa: K.grupa, side: K.strona, typ: K.typ || "debiut", eco: lines.length ? [...new Set(lines.map(l => l.eco))].sort().filter((_, i, a) => i === 0 || i === a.length - 1).join("–") : "", warianty: N.filter(n => n.n && n.t === "t").length, pozycje: N.length, linie: N.filter(n => ["t", "e"].includes(n.t) && !r.kids[n.i].some(k => ["t", "e"].includes(N[k].t))).length, bledy: N.filter(n => n.t === "b").length, kb: 0, szukaj: [...new Set(lines.flatMap(l => (l.name + " " + OPIS.nazwa(l.name)).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").split(/[^a-z0-9]+/)).filter(w => w.length >= 4 && !STOP.has(w)))].join(" ") }; };
const STOP = new Set(["variation", "defense", "attack", "gambit", "opening", "system", "line", "main", "wariant", "obrona", "atak", "otwarcie", "partia", "linia", "glowna", "accepted", "declined", "przyjety", "odrzucony", "with"]);
const groups = assign(), todo = CFG.kursy.filter(k => (!only.length || only.includes(k.id)) && (k.typ === "pulapki" || groups[k.id]?.length));
if (FLAGS.includes("--przydzial")) { for (const k of CFG.kursy) console.log(k.id.padEnd(22), String(groups[k.id]?.length || 0).padStart(4)); process.exit(0); }
const index = fs.existsSync(`${OUT}/index.json`) ? JSON.parse(fs.readFileSync(`${OUT}/index.json`, "utf8")) : [];
const queue = [...todo].sort((a, b) => (groups[b.id]?.length || 0) - (groups[a.id]?.length || 0)), engines = Array.from({ length: WORKERS }, engine);
await Promise.all(engines.map(async E => { for (let K; (K = queue.shift());) { const t0 = Date.now(), lines = groups[K.id] || [];
  const r = K.typ === "pulapki" ? await buildTraps(JSON.parse(fs.readFileSync("narzedzia/pulapki.json", "utf8")), E) : await build(K, lines, E); texts(r.nodes);
  const out = pack(K, r), txt = JSON.stringify(out); fs.writeFileSync(`${OUT}/${K.id}.json`, txt); const m = meta(K, r, lines); m.kb = Math.round(txt.length / 1024); if (K.typ === "pulapki") m.warianty = r.ok.length;
  const i = index.findIndex(x => x.id === K.id); if (i >= 0) index[i] = m; else index.push(m); saveCache();
  console.log(`${K.id}: ${lines.length} linii z bazy, ${r.nodes.length} pozycji, ${m.bledy} błędów, ${m.kb} KB, ${Math.round((Date.now() - t0) / 1000)} s`); for (const w of r.warn) console.log("  UWAGA", w); } }));
const order = Object.fromEntries(CFG.kursy.map((k, i) => [k.id, i])); index.sort((a, b) => (order[a.id] ?? 999) - (order[b.id] ?? 999));
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify(index.filter(x => order[x.id] != null), null, 1)); saveCache(); engines.forEach(e => e.quit()); process.exit(0);
