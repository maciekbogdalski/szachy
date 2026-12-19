"use strict";
// Jedno źródło prawdy: opracowanie na Lichess. Czyta je aplikacja i widget.
//  - Partia z ruchami to rozdział z tagami White, Black, Result i Date.
//  - Wyniki bez ruchów, stan początkowy i dokładność z silnika telefonu stoją w komentarzu jednego rozdziału („dziennik”).
// Każdy wpis dziennika ma czas zmiany, więc przy dwóch urządzeniach wygrywa nowszy.
let evals = store.get("evals", {}), pgn = store.get("pgn"), queue = store.get("queue", []), book = store.get("book", {}), auth = store.get("auth"), mine = store.get("mine", {}), asked = store.get("asked", {}), alias = {}, games = [], ledger = { all: [], e: {} }, source = "", problem = "", ids = [];
pgn = { at: pgn?.at || 0, text: String(pgn?.text ?? pgn?.pgn ?? "") };
queue = (Array.isArray(queue) ? queue : []).map(q => (q.k ? q : { ...q, k: "add", r: q.res === "1-0" ? q.w : q.res === "0-1" ? 1 - q.w : -1 }));   // zapis z poprzedniej wersji
const resOf = (r, w) => (r < 0 ? "1/2-1/2" : r === w ? "1-0" : "0-1"), uid = () => "q" + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);

// DZIENNIK: [id|czas|pola]. start: dwie liczby. q… i w…: data, kto wygrał (0, 1, r), kto białymi (0, 1, n) albo x (usunięty). a + id rozdziału: dokładność.
// Gdyby dziennik powstał dwa razy, czytam wszystkie kopie (wygrywa nowszy wpis) i piszę do wszystkich, aż ktoś usunie zbędną.
const readOne = chunk => { const out = { c: chunk.match(/\[ChapterURL "[^"]*\/(\w{8})"/)?.[1] ?? "", e: {} };
  for (const [, i, t, f] of chunk.matchAll(/\[([a-z]\w*)\|([0-9a-z]+)\|([^\]]*)\]/g)) { const v = f.split("|").map(x => x.trim()), e = { i, t: parseInt(t, 36) }; if (i === "start") e.s = v.map(Number); else if (i === "konta") e.u = v.map(x => (x === "-" ? "" : x)); else if (i[0] === "a") e.a = v.map(Number); else if (v[0] === "x") e.x = 1; else if (i[0] === "t") e.tc = v[0] === "-" ? "" : v[0]; else Object.assign(e, { d: v[0], r: v[1] === "r" ? -1 : +v[1], w: v[2] === "n" ? -1 : +v[2], tc: v[3] || "" }); if (e.x || (e.a ?? e.s)?.every(Number.isFinite) || (e.u?.length === 2 && e.u.every(x => /^[\w-]{0,30}$/.test(x))) || (i[0] === "t" && (e.tc === "" || cat(e.tc))) || (/^\d{4}\.\d\d\.\d\d$/.test(e.d) && e.r >= -1 && e.w >= -1)) out.e[i] = e; }
  return out; };
const readLedger = text => { const all = text.split(/\n\n+(?=\[Event )/).filter(c => /\[start\|/.test(c)).map(readOne), e = {}; for (const l of all) for (const x of Object.values(l.e)) if (!(e[x.i]?.t >= x.t)) e[x.i] = x; return { all, e }; };
const writeEntry = e => `[${e.i}|${e.t.toString(36)}|${e.u ? e.u.map(x => x || "-").join("|") : e.s ? e.s.join("|") : e.a ? e.a.map(Math.round).join("|") : e.x ? "x" : e.i[0] === "t" ? e.tc || "-" : [e.d, e.r < 0 ? "r" : e.r, e.w < 0 ? "n" : e.w, ...(e.tc ? [e.tc] : [])].join("|")}]`;
const human = e => (e.u ? "Konta Lichess" : e.s ? `Stan początkowy ${e.s.map(n => String(n).replace(".", ",")).join(" : ")}` : e.a ? "Dokładność" : e.x ? "Usunięty" : e.i[0] === "t" ? "Tempo" : `${e.d.split(".").reverse().join(".")} ${e.r < 0 ? "remis" : e.r ? "wygrała Paola" : "wygrał Maciek"}${e.tc ? ", " + tempoName(e.tc).toLowerCase() : ""}`);
const startOf = () => book.start?.s ?? START, accounts = () => book.konta?.u ?? ["", ""];
const wanted = e => e.i[0] !== "a" || games.some(g => "a" + g.id === e.i && g.local);   // dokładność z telefonu tylko tam, gdzie nie ma analizy Lichess
const behind = l => Object.values(book).some(e => wanted(e) && !(l.e[e.i]?.t >= e.t)), dirty = () => (ledger.all.length ? ledger.all.some(behind) : behind(ledger));
const ledgerPgn = () => `[Event "Wyniki"]\n[ChapterName "Wyniki bez zapisu ruchów"]\n[Result "*"]\n\n{ Wyniki partii bez zapisu ruchów. Prowadzi je aplikacja Szachy, nie zmieniaj tego tekstu ręcznie. ${[book.start ?? { i: "start", t: 0, s: START }, ...Object.values(book).filter(e => e.i !== "start" && wanted(e)).sort((a, b) => ((a.d ?? "") < (b.d ?? "") ? -1 : 1))].map(e => human(e) + " " + writeEntry(e)).join(" ")} } *`;
const note = e => { book[e.i] = { ...e, t: Math.max(Date.now(), (book[e.i]?.t ?? 0) + 1) }; store.set("book", book); };
const isResult = e => /^[qw]/.test(e.i) && !e.x;

// LISTA PARTII: rozdziały z Lichess ze zmianami, które jeszcze nie dotarły, partie w kolejce i wyniki z dziennika.
function rebuild() { const list = parse(pgn.text), there = new Set(list.map(g => g.id)); ledger = readLedger(pgn.text); for (const e of Object.values(ledger.e)) if (!(book[e.i]?.t >= e.t)) book[e.i] = e; store.set("book", book);
  const same = q => q.tried && q.san.length && list.find(g => g.d === q.d && g.res === resOf(q.r, q.w) && g.w === q.w && keyOf(g.san) === keyOf(q.san));
  queue = queue.filter(q => { if (q.k !== "add") return true; const hit = q.sent ? (there.has(q.sent) ? q.sent : "") : same(q)?.id; if (hit) { alias[q.id] = hit; mine[hit] ??= 1; store.set("mine", mine); return false; } return !(q.sent && Date.now() - q.sentAt > 6e5); }); store.set("queue", queue);
  const gone = new Set(queue.filter(q => q.k === "del").map(q => q.c)), edits = Object.fromEntries(queue.filter(q => q.k === "tags").map(q => [q.c, q]));
  for (const g of list) { const q = edits[g.id]; if (q) { const swap = g.w !== q.w; Object.assign(g, { d: q.d, w: q.w, r: q.r, res: resOf(q.r, q.w), wait: !q.sentAt }); if (swap) { if (g.acc) g.acc.reverse(); for (const k in g.err) g.err[k].reverse(); } } }
  const blank = { url: "", eco: "", full: "", o: "", nag: [], best: [], ev: [] };
  for (const g of list) { const t = book["t" + g.id]; if (t) g.tc = t.tc; }
  games = [...queue.filter(q => q.k === "add").map(q => finish({ ...blank, nag: [], best: [], ev: [], id: q.id, d: q.d, w: q.w, r: q.r, res: resOf(q.r, q.w), san: q.san, tc: q.tc || "", wait: !q.sent })).reverse(), ...Object.values(book).filter(isResult).sort((a, b) => b.t - a.t).map(e => finish({ ...blank, id: e.i, d: e.d, w: e.w, r: e.r, res: resOf(e.r, Math.max(0, e.w)), san: [], tc: e.tc || "", quick: true, wait: !(ledger.e[e.i]?.t >= e.t) })), ...list.filter(g => !gone.has(g.id)).reverse()]
    .map((g, i) => [g, i]).sort((a, b) => (a[0].d < b[0].d ? 1 : a[0].d > b[0].d ? -1 : a[1] - b[1])).map(x => x[0]); lines.clear(); }
const counted = g => g.quick || g.d >= SINCE;
const score = () => { const s = [...startOf()]; for (const g of games) if (counted(g)) { s[0] += gain(g, 0); s[1] += gain(g, 1); } return s; };
const analysed = () => games.filter(g => g.acc), unsent = () => queue.filter(q => !q.sent && !q.sentAt).length + (dirty() ? Object.values(book).filter(e => e.i[0] !== "a" && !(ledger.e[e.i]?.t >= e.t)).length : 0);

// ZMIANY. Każda działa od razu na ekranie, a na Lichess trafia, gdy jest internet i zgoda.
const change = { add(x) { const id = uid(); queue.push({ k: "add", id, d: x.d, w: x.w, r: x.r, san: x.san, tc: x.tc || "" }); store.set("queue", queue); return id; },
  result(x) { const i = x.i ?? uid(); note({ i, d: x.d, r: x.r, w: x.w, tc: x.tc || "" }); return i; },
  edit(g, x) { const v = { d: x.d, r: x.r, w: x.w }; if (g.quick) return note({ i: g.id, ...v, tc: x.tc ?? g.tc ?? "" }); const add = queue.find(q => q.k === "add" && q.id === g.id), c = add?.sent || g.id;
    if (add && !add.sent) Object.assign(add, v, { tc: x.tc ?? add.tc }); else { queue = queue.filter(q => !(q.k === "tags" && q.c === c)); queue.push({ k: "tags", c, ...v }); if (x.tc !== undefined && x.tc !== (g.tc || "")) note({ i: "t" + c, tc: x.tc }); } store.set("queue", queue); },
  remove(g) { if (g.quick) return note({ i: g.id, x: 1 }); const add = queue.find(q => q.k === "add" && q.id === g.id), c = add?.sent || g.id; queue = queue.filter(q => q !== add && q.c !== c); if (!add || add.sent) queue.push({ k: "del", c }); store.set("queue", queue); } };

// LICHESS: odczyt bez logowania, zapis po zgodzie (OAuth PKCE)
const home = () => location.origin + location.pathname, CLIENT = "szachy-maciek-paola";
class Say extends Error {}
async function login() { const b64 = a => btoa(String.fromCharCode(...new Uint8Array(a))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""), rnd = n => b64(crypto.getRandomValues(new Uint8Array(n))), verifier = rnd(48), state = rnd(16); store.set("pkce", { verifier, state, at: Date.now(), back: route() });
  const challenge = b64(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier))); location.href = `${LI}/oauth?` + new URLSearchParams({ response_type: "code", client_id: CLIENT, redirect_uri: home(), scope: "study:write", code_challenge_method: "S256", code_challenge: challenge, state }); }
async function landed() { const q = new URLSearchParams(location.search); if (!q.has("state") || !(q.has("code") || q.has("error"))) return; const k = store.get("pkce"); store.set("pkce", null); history.replaceState(null, "", home() + "#" + (k?.state === q.get("state") && k.back || "mecz"));
  if (!k || k.state !== q.get("state") || Date.now() - k.at > 36e5) return toast("Logowanie wygasło. Spróbuj jeszcze raz."); if (q.has("error")) return toast("Lichess nie dostał zgody, więc zmiany zostają w telefonie.");
  try { const r = await fetch(LI + "/api/token", { method: "POST", body: new URLSearchParams({ grant_type: "authorization_code", code: q.get("code"), code_verifier: k.verifier, redirect_uri: home(), client_id: CLIENT }) }); if (!r.ok) throw 0; const t = await r.json(); auth = { token: t.access_token, until: Date.now() + t.expires_in * 1000 };
    try { const a = await fetch(LI + "/api/account", { headers: { Authorization: "Bearer " + auth.token } }); if (a.ok) auth.user = (await a.json()).username; } catch {} store.set("auth", auth); toast("Połączono z Lichess."); } catch { toast("Nie udało się zalogować. Sprawdź internet i spróbuj ponownie."); } }
async function logout() { const t = auth?.token; auth = null; store.set("auth", null); draw(true); toast("Odłączono Lichess."); try { await fetch(LI + "/api/token", { method: "DELETE", headers: { Authorization: "Bearer " + t } }); } catch {} }

const pgnOf = (g, notes) => { const w = NAMES[Math.max(0, g.w)], b = NAMES[1 - Math.max(0, g.w)], [y, m, d] = g.d.split("."), res = resOf(g.r, Math.max(0, g.w)); return `[Event "${w} – ${b}"]\n[ChapterName "${d}.${m}.${y} ${w} – ${b}"]\n[White "${w}"]\n[Black "${b}"]\n[Date "${g.d}"]\n[Result "${res}"]\n${exact(g.tc) ? `[TimeControl "${g.tc}"]\n` : ""}\n${g.san.map((s, i) => { const q = notes ? g.nag[i] : ""; return (i % 2 ? "" : i / 2 + 1 + ". ") + s + q + (q && q !== "?!" && g.best[i] ? ` { ${WORD[q]}. Lepsze było ${g.best[i]}. }` : ""); }).join(" ")}${g.san.length ? " " : ""}${res}`; };
let sending = false, lastLedger = "", wrote = 0;   // wrote: czas ostatniego zapisu, po nim czytam z pominięciem kopii
async function send() { if (sending || !auth || !ids.length) return; sending = true; problem = ""; let done = 0, changed = false; const main = ids[0], into = ids.at(-1), studyOf = c => games.find(g => g.id === c)?.url.match(/study\/(\w{8})/)?.[1] ?? into;
  const call = async (method, path, text) => { const r = await fetch(`${LI}/api/study/${path}`, { method, headers: { Authorization: "Bearer " + auth.token }, body: text == null ? undefined : new URLSearchParams({ pgn: text }) }).finally(() => (wrote = Date.now()));
    if (r.status === 401) { auth = null; store.set("auth", null); throw new Say("Dostęp do Lichess wygasł. Połącz się ponownie."); } if (r.status === 429) throw new Say("Lichess prosi o przerwę. Zmiany wyślą się później."); if (r.status >= 500) throw new Say("Lichess ma chwilowy problem. Zmiany wyślą się później."); return r; };
  const imported = async (study, text) => { const r = await call("POST", study + "/import-pgn", text), j = await r.json().catch(() => ({})), id = j.chapters?.[0]?.id; if (r.ok && id) return id; if (/too many chapters/i.test(JSON.stringify(j))) throw new Say("Opracowanie ma już 64 rozdziały. Załóż nowe i dodaj jego link w zakładce Mecz."); if (r.ok || r.status === 403 || r.status === 404) throw new Say("To konto nie może edytować tego opracowania."); return ""; };
  try { for (const q of [...queue]) { if (q.sent || q.sentAt || !queue.includes(q)) continue;
      if (q.k === "add") { if (q.tried) { wrote = Date.now(); if (!await live()) throw 0; if (!queue.includes(q)) continue; } q.tried = 1; store.set("queue", queue); let id; try { id = await imported(into, pgnOf(q)); } catch (e) { if (e instanceof Say) q.tried = 0; throw e; } if (!id) { q.tried = 0; problem = "Lichess nie przyjął jednej partii. Zostaje w telefonie."; continue; } q.sent = id; alias[q.id] = id; mine[id] = 1; store.set("mine", mine); if (q.tc) note({ i: "t" + id, tc: q.tc }); }
      else if (q.k === "tags") { const r = await call("POST", `${studyOf(q.c)}/${q.c}/tags`, `[White "${NAMES[q.w]}"]\n[Black "${NAMES[1 - q.w]}"]\n[Result "${resOf(q.r, q.w)}"]\n[Date "${q.d}"]\n\n*`); if (!r.ok) { problem = "Lichess nie przyjął poprawki."; queue = queue.filter(x => x !== q); continue; } }
      else { const r = await call("DELETE", `${studyOf(q.c)}/${q.c}`); if (!r.ok && r.status !== 404) { problem = "Lichess nie usunął partii."; queue = queue.filter(x => x !== q); continue; } }
      q.sentAt = Date.now(); done++; changed = true; store.set("queue", queue); }
    // Nowy rozdział dziennika zakładam tylko wtedy, gdy świeży odczyt mówi, że go nie ma.
    if (dirty()) { wrote = Date.now(); if (!await live()) throw 0; const text = ledgerPgn(); if (dirty() && text !== lastLedger) { let ok = ledger.all.length > 0; for (const l of ledger.all) if (behind(l)) ok = (await call("POST", `${main}/${l.c}/moves`, text)).ok && ok; if (!ok && (ledger.all.length || !(await imported(main, text)))) throw new Say("Lichess nie przyjął wyniku. Zostaje w telefonie."); lastLedger = text; done++; changed = true; } }
    for (const g of games) if (g.local && mine[g.id] === 1 && !asked[g.id] && !g.noted) { const r = await call("POST", `${studyOf(g.id)}/${g.id}/moves`, pgnOf(g, true)); mine[g.id] = r.ok ? 2 : 3; store.set("mine", mine); changed = true; } }
  catch (e) { problem = e instanceof Say ? e.message : "Brak internetu. Zmiany wyślą się później."; }
  finally { sending = false; if (problem) toast(problem); rebuild(); if (calm()) draw(true); if (changed) { await live(); if (done && !problem && !$("#toast.on button")) toast("Zapisano na Lichess."); } } }

let fetched = 0;
// Lichess pozwala trzymać kopię opracowania przez 10 sekund. Po własnym zapisie kopia jest nieaktualna, więc zmieniam adres.
async function live(loud) { if (!ids.length) return false; fetched = Date.now(); const t0 = fetched, mark = () => games.map(g => g.id + g.r + g.w + g.d + g.san.length + !!g.acc + !!g.local + !!g.wait).join() + score().join() + ledger.all.length;
  try { const text = (await Promise.all(ids.map(async id => { const r = await fetch(`${LI}/api/study/${id}.pgn?variations=false&clocks=false${loud || Date.now() - wrote < 2e4 ? "&t=" + Date.now() : ""}`, { cache: "no-store" }); if (!r.ok) throw new Say(r.status); return r.text(); }))).join("\n\n\n"); if (!/\[Event /.test(text)) throw new Say("PGN");
    const old = mark(), first = !source, waiting = Object.keys(asked).filter(id => !games.find(g => g.id === id && g.acc && !g.local)); pgn = { at: Date.now(), text }; store.set("pgn", pgn); queue = queue.filter(q => q.k === "add" || !q.sentAt || q.sentAt > t0); rebuild(); source = "Pobrano z Lichess " + when(pgn.at) + ".";
    const ready = waiting.filter(id => games.some(g => g.id === id && g.acc && !g.local)); for (const id of ready) delete asked[id]; if (ready.length) { store.set("asked", asked); toast("Analiza z Lichess jest gotowa."); }
    if ((loud || first || old !== mark()) && calm()) draw(true); else if ($("#state")) $("#state").textContent = source; if (loud) toast("Pobrano partie z Lichess."); analyse(); if (dirty() && auth && !sending) send(); return true; }
  catch (e) { source = (e instanceof Say ? "Lichess nie udostępnił opracowania. Sprawdź, czy nie jest prywatne." : "Brak połączenia z Lichess.") + (pgn.at ? " Widzisz stan z " + when(pgn.at) + "." : ""); if (loud) toast(source); if (route() === "mecz" && calm()) draw(true); return false; } }

// SILNIK: Stockfish 19 w osobnym wątku, ta sama mała sieć co na Lichess. Gdy telefon go nie uruchomi, zostaje starszy.
const scoreOf = (s, side) => { const m = s.match(/ score (cp|mate) (-?\d+)/); return !m || /(lower|upper)bound/.test(s) ? null : m[1] === "cp" ? { cp: +m[2] * side } : { m: Math.abs(+m[2]), cp: (+m[2] > 0 || (m[2] === "0" && side < 0) ? 1000 : -1000) * side }; };
const boot = (line, dead) => { const run = src => { const w = new Worker(src); let ok = false; const fail = () => { if (ok) return; ok = true; w.terminate(); src === "sf19.js" ? (box.w = run("stockfish.wasm.js"), box.again?.()) : dead(); }; w.onerror = fail; w.onmessage = e => { const s = String(e.data); if (s.startsWith("uciok")) ok = true; line(s); }; setTimeout(fail, 20000); w.postMessage("uci"); for (const o of ["Hash value 16", "Contempt value 0", "Analysis Contempt value Off"]) w.postMessage("setoption name " + o); w.postMessage("isready"); return w; }, box = { post: s => box.w.postMessage(s) }; box.w = run("sf19.js"); return box; };
// Pozycje po kolei: ocena, najlepszy ruch, a na życzenie także drugi najlepszy
const engine = { w: null, jobs: [], busy: false,
  start() { if (this.w) return; this.w = boot(s => this.line(s), () => { this.dead = true; this.cur?.no(new Error("engine")); }); this.w.again = () => this.cur && this.run(); },
  line(s) { const c = this.cur; if (!c) return; const v = scoreOf(s, c.side); if (v) { const k = +(s.match(/ multipv (\d+)/)?.[1] ?? 1) - 1; c.lines[k] = { ...v, best: s.match(/ pv (\S+)/)?.[1], pv: s.match(/ pv (.*)$/)?.[1].trim().split(" ") }; } if (s.startsWith("bestmove")) { this.cur = null; this.busy = false; const { best, ...v } = c.lines[0] ?? {}; c.ok({ ...v, best: s.split(" ")[1], second: c.lines[1], lines: c.lines.filter(Boolean) }); this.next(); } },
  ask(fen, depth = 17, first, multi = 1, time = 700) { return new Promise((ok, no) => { const j = { fen, depth, ok, no, multi, time, lines: [], side: fen.split(" ")[1] === "w" ? 1 : -1 }; first ? this.jobs.unshift(j) : this.jobs.push(j); this.start(); this.next(); }); },
  next() { if (this.busy || !this.jobs.length) return; this.busy = true; this.cur = this.jobs.shift(); this.run(); },
  run() { const c = this.cur; this.w.post("setoption name MultiPV value " + c.multi); this.w.post("position fen " + c.fen); this.w.post(`go depth ${c.depth} movetime ${c.time}`); } };
// Na żywo: jedna pozycja, trzy warianty, ocena rośnie z głębokością. seen pamięta obejrzane pozycje.
const seen = new Map(), liveEngine = { w: null, cur: null, want: null, t: 0,
  go(fen, cb) { const old = seen.get(fen); if (old) cb(old); if (old?.done) return this.stop(); this.want = { fen, cb, side: fen.split(" ")[1] === "w" ? 1 : -1, lines: [], depth: 0 }; if (!this.w) { this.w = boot(s => this.line(s), () => { this.dead = true; cb({ dead: true, lines: [] }); }); this.w.again = () => { this.want ??= this.cur; this.cur = null; this.next(); }; this.w.post("setoption name MultiPV value 3"); } this.cur ? this.w.post("stop") : this.next(); },
  stop() { this.want = null; if (this.cur) this.w.post("stop"); },
  next() { if (!this.want) return; const c = this.cur = this.want; this.want = null; this.w.post("setoption name MultiPV value 3"); this.w.post("position fen " + c.fen); this.w.post("go depth 26 movetime 15000"); },
  line(s) { const c = this.cur; if (!c) return; const v = scoreOf(s, c.side), pv = s.match(/ pv (.+)$/)?.[1]; if (v && pv) { const k = +(s.match(/ multipv (\d+)/)?.[1] ?? 1) - 1, d = +s.match(/ depth (\d+)/)[1]; c.lines[k] = { ...v, pv: pv.split(" "), depth: d }; if (!k) c.depth = d; if (!c.t) c.t = setTimeout(() => this.tell(c), c.depth < 10 ? 60 : 160); }
    if (s.startsWith("bestmove")) { clearTimeout(c.t); this.cur = null; if (!this.want && c.lines.length) this.tell(c, true); else if (c.depth >= 12) this.keep(c); this.next(); } },
  keep(c, done) { const old = seen.get(c.fen), r = { lines: c.lines.slice(), depth: c.depth, done }; if (!old || old.depth <= c.depth) seen.set(c.fen, r); if (seen.size > 400) seen.delete(seen.keys().next().value); return seen.get(c.fen); },
  tell(c, done) { c.t = 0; const r = this.keep(c, done); if (!this.want && (this.cur === c || done)) c.cb(r); } };
const working = { id: null, part: 0 };
async function analyse() { if (working.id || document.visibilityState !== "visible" || engine.dead) return; const g = games.find(g => !g.acc && g.san.length > 5 && !(keyOf(g.san) in evals)); if (!g) return; const key = keyOf(g.san); working.id = key; working.part = 0;
  try { const pos = replay(g); if (pos.length !== g.san.length + 1) { evals[key] = null; return; } const half = store.get("part"), go = half?.key === key, ev = go ? half.ev : [], best = go ? half.best : [];
    for (let i = best.length; i < pos.length; i++) { const c = new Chess(pos[i].fen); let e; if (c.in_checkmate()) e = { m: 0 }; else if (c.game_over()) e = { cp: 0 }; else e = await engine.ask(pos[i].fen);
      if (i) ev.push(e.m === 0 ? "#0" : "m" in e ? "#" + (e.cp < 0 ? "-" : "") + e.m : e.cp); if (i < g.san.length) best.push((e.best && c.move({ from: e.best.slice(0, 2), to: e.best.slice(2, 4), promotion: e.best[4] })?.san) || ""); if (i % 8 === 7) store.set("part", { key, ev, best }); working.part = (i + 1) / pos.length; $$(`[data-work="${key}"]`).forEach(x => { x.textContent = Math.round(working.part * 100) + "%"; x.closest(".job")?.style.setProperty("--p", working.part); }); }
    evals[key] = { ev, best }; store.set("evals", evals); store.set("part", null); rebuild(); for (const x of games) if (x.local && x.url && !book["a" + x.id]) note({ i: "a" + x.id, a: x.acc }); if (calm()) draw(true); if (auth) send(); }
  catch { engine.dead = true; } finally { working.id = null; } if (!engine.dead) analyse(); }
