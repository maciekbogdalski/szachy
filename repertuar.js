// Repertuary: pełne drzewa wariantów (debiuty/*.json z narzedzia/drzewa.mjs). Uczysz się, grając KAŻDY swój ruch od 1. ruchu;
// przeciwnik odpowiada tak, jak grają gracze klubowi. Każdy Twój ruch ma własne powtórki. Komentarze są z kursu, z reguł (opis.js)
// albo ze Stockfisha; model językowy tylko na żądanie („Zapytaj trenera”).
const Rep = (() => {
  const trees = {}, GAP = [0, 1, 3, 7, 16, 35, 80, 180], today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  let list = null, R = null;
  const epd = f => f.split(" ").slice(0, 4).join(" "), srs = () => store.get("rep-srs", {}), keyOf = (t, n) => epd(t.n[n.p].f) + "|" + n.s;
  const card = (t, n) => srs()[keyOf(t, n)], learned = (t, n) => (card(t, n)?.l || 0) >= 1, due = (t, n) => { const c = card(t, n); return !!c && c.l >= 1 && c.d <= today(); };
  function grade(t, n, ok, fresh) { const s = srs(), k = keyOf(t, n), c = s[k] || { l: 0, d: 0, n: 0 }; if (fresh) { c.l = Math.max(c.l, 1); c.d = today() + 1; } else if (ok) { if (c.d <= today()) { c.l = Math.min(GAP.length - 1, c.l + 1); c.d = today() + GAP[c.l]; } } else { c.l = 1; c.d = today() + 1; c.n++; } s[k] = c; store.set("rep-srs", s); }
  async function index() { if (list) return list; try { list = await (await fetch("debiuty/index.json", { cache: "no-cache" })).json(); } catch { list = []; } return list; }
  async function tree(id) { if (trees[id]) return trees[id]; const t = await (await fetch(`debiuty/${id}.json`, { cache: "no-cache" })).json(); prep(t); return (trees[id] = t); }
  const weight = n => n.q ?? (n.src === "kurs" ? 30 : 4);
  function prep(t) { t.kids = t.n.map(() => []); t.n.forEach((n, i) => { n.i = i; if (n.p >= 0) t.kids[n.p].push(i); }); for (const k of t.kids) k.sort((a, b) => weight(t.n[b]) - weight(t.n[a]));
    t.main = i => t.kids[i].filter(k => "or".includes(t.n[k].t)); t.lines = []; const walk = (i, path) => { const ks = t.main(i); if (!ks.length && i) t.lines.push(path); for (const k of ks) walk(k, [...path, k]); }; walk(0, []);
    t.reach = path => path.reduce((a, i) => a * (t.n[i].t === "r" && t.n[i].q != null ? t.n[i].q / 100 : 1), 1); t.lines.forEach(l => (l.reach = t.reach(l))); }
  const label = (t, n) => { const f = t.n[n.p].f.split(" "); return `${f[5]}${f[1] === "w" ? "." : "…"}${n.s}`; };
  const nameOf = (t, path) => { for (let k = path.length - 1; k >= 0; k--) if (t.n[path[k]].n) return OPIS.nazwa(t.n[path[k]].n); return t.tytul; };
  const planOf = (t, i) => { while (i > 0) { if (t.n[i].plan) return t.n[i].plan; i = t.n[i].p; } return ""; };
  const ours = (t, path) => path.map(i => t.n[i]).filter(n => n.t === "o");
  const pathTo = (t, i) => { const a = []; while (i > 0) { a.unshift(i); i = t.n[i].p; } return a; };
  const stats = t => { const o = t.n.filter(n => n.t === "o"); return { all: o.length, known: o.filter(n => learned(t, n)).length, due: o.filter(n => due(t, n)).length, bledy: t.n.filter(n => n.t === "b").length }; };
  const shortName = s => (s || "").replace(/^[^:]+: /, "");

  // ---------- Półka w Treningu ----------
  const shelfBox = () => { setTimeout(fill, 0); return `<section class="reps" id="rep-shelf" aria-busy="true"><h2>Repertuary</h2><p class="soft sm">Pełne drzewa wariantów z partii graczy klubowych i oceną Stockfisha. Grasz każdy swój ruch.</p><div class="rgrid" id="rep-grid"></div></section>`; };
  async function fill() { const box = $("#rep-grid"); if (!box) return; const L = await index(); if (!L.length) { box.innerHTML = `<p class="soft sm">Drzewa jeszcze się budują.</p>`; return; }
    const ts = await Promise.all(L.map(r => tree(r.id).catch(() => null))); if (!$("#rep-grid")) return; let dueAll = 0;
    box.innerHTML = L.map((r, k) => { const t = ts[k]; if (!t) return ""; const s = stats(t); dueAll += s.due; return `<a class="rcard" href="#rep-${r.id}" style="--tone:${r.kolor}"><b>${esc(r.tytul)}</b><span class="sm">${esc(r.pod)}${r.dla ? ` · ${esc(r.dla)}` : ""}</span><span class="sm soft">${s.known} z ${s.all} ruchów${s.due ? ` · do powtórki ${s.due}` : ""}</span><i class="c-bar"><i style="width:${(100 * s.known) / Math.max(1, s.all)}%"></i></i></a>`; }).join("");
    $("#rep-shelf").removeAttribute("aria-busy"); if (dueAll) box.insertAdjacentHTML("beforebegin", `<div class="ask due"><span><b>Powtórka repertuaru: ${pl(dueAll, "ruch", "ruchy", "ruchów")}</b><span class="sm">Każdy ruch wraca, zanim go zapomnisz.</span></span><a class="btn dark" href="#repx-all-powt">Powtórz</a></div>`); }

  // ---------- Strona repertuaru z mapą wariantów ----------
  function home(id) { setTimeout(() => drawHome(id), 0); return `<div class="rep" id="rep-home"><div class="bar two"><a href="#trening" aria-label="Wróć">${icon(I.back)}</a><div><b id="rh-t">Repertuar</b><span class="sm soft" id="rh-s"></span></div><span></span></div><div id="rh-body" aria-busy="true"><p class="soft">Wczytuję drzewo wariantów…</p></div></div>`; }
  async function drawHome(id) { const t = await tree(id).catch(() => null), b = $("#rh-body"); if (!b) return; if (!t) { b.innerHTML = `<p class="soft">Nie udało się wczytać drzewa.</p>`; return; }
    const s = stats(t), next = t.lines.find(l => ours(t, l).some(n => !learned(t, n))), plans = t.lines.filter(l => planOf(t, l.at(-1))).length;
    $("#rh-t").textContent = t.tytul; $("#rh-s").textContent = `${t.pod}${t.dla ? " · " + t.dla : ""}`; document.querySelector("#rep-home").style.setProperty("--tone", t.kolor);
    const root = (() => { let i = 0; const a = []; while (t.main(i).length === 1) { i = t.main(i)[0]; a.push(i); } return { i, txt: a.map(k => label(t, t.n[k])).join(" ") }; })();
    b.innerHTML = `<p class="rintro">${esc(t.intro || "")}</p>
      <div class="rstat"><span><b>${s.known}</b> z ${s.all} ruchów</span><span><b>${t.lines.length}</b> linii</span><span><b>${s.bledy}</b> typowych błędów</span></div>
      ${t.dane === "teoria" ? `<p class="sm soft">Teraz drzewo jest z teorii i Stockfisha. Częstości z partii klubowych dojdą po dodaniu tokenu Lichess.</p>` : ""}
      <div class="btns col"><a class="btn gold wide" href="#repx-${id}-ucz">${next ? `Ucz się: ${esc(shortName(nameOf(t, next)))}` : "Wszystko poznane: ucz się od nowa"}</a>
        <div class="racts"><a class="btn line" href="#repx-${id}-powt">Powtórka${s.due ? ` (${s.due})` : ""}</a><a class="btn line" href="#repx-${id}-spar">Sparing</a>${s.bledy ? `<a class="btn line" href="#repx-${id}-kara">Kara za błędy</a>` : ""}${plans ? `<a class="btn line" href="#repx-${id}-plany">Plany</a>` : ""}</div></div>
      <h2>Mapa wariantów</h2><p class="sm soft">${esc(root.txt)}</p><ul class="rmap">${branch(t, root.i, 0, id)}</ul>
      ${t.n.some(n => n.t === "x") ? `<h2>Uważaj</h2><ul class="rwarn">${t.n.filter(n => n.t === "x").map(n => `<li><b>${esc(label(t, n))}?</b> <span class="sm">${esc(n.c || n.a || "")}</span></li>`).join("")}</ul>` : ""}`;
    b.removeAttribute("aria-busy"); }
  // Gałęzie: od każdego wyboru przeciwnika pokazuje jego odpowiedzi z częstością, nazwą i postępem.
  function branch(t, i, depth, id) { const rs = t.main(i).filter(k => t.n[k].t === "r"); let html = "";
    for (const k of rs) { let j = k, nm = t.n[k].n; while (t.main(j).length === 1) { j = t.main(j)[0]; nm = t.n[j].n || nm; }
      const sub = []; const all = x => { for (const y of t.main(x)) { sub.push(y); all(y); } }; sub.push(k); all(k); const o = sub.map(x => t.n[x]).filter(n => n.t === "o"), kn = o.filter(n => learned(t, n)).length, du = o.filter(n => due(t, n)).length, n = t.n[k];
      const row = `<a class="rrow" href="#repx-${id}-ucz-${k}"><span class="rmv">${esc(label(t, n))}</span><span class="rnm">${esc(shortName(OPIS.nazwa(nm)) || "")}</span>${n.q != null ? `<span class="rq">${Math.round(n.q)}%</span>` : n.src === "silnik" ? `<span class="rq soft">silnik</span>` : ""}<span class="rpg" title="${kn} z ${o.length} ruchów"><i style="width:${(100 * kn) / Math.max(1, o.length)}%"></i></span>${du ? `<span class="rdue">${du}</span>` : ""}</a>`;
      const deeper = t.main(j).some(x => t.n[x].t === "r") ? branch(t, j, depth + 1, id) : "";
      html += deeper ? `<li><details${depth < 1 ? " open" : ""}><summary>${row}</summary><ul>${deeper}</ul></details></li>` : `<li>${row}</li>`; }
    return html; }

  // ---------- Ekran treningu ----------
  const MODES = { ucz: "Nauka linii", powt: "Powtórka", spar: "Sparing z repertuarem", kara: "Kara za błędy", plany: "Plany i struktury" };
  const parse = arg => { const m = arg.match(/^(.+?)-(ucz|powt|spar|kara|plany)(?:-(\d+))?$/) || []; return [m[1] || "all", m[2] || "powt", m[3]]; };
  function trainView(arg) { const [id, mode] = parse(arg); return `<div class="fit drill rtrain"><div class="bar two"><a href="${id === "all" ? "#trening" : "#rep-" + id}" aria-label="Wróć">${icon(I.back)}</a><div><b id="r-title">${esc(MODES[mode] || "Trening")}</b><span class="sm soft" id="r-sub"></span></div><span><b id="r-count" class="qc"></b></span></div>
      <div class="lstage"><div id="rboard"></div></div><div class="qdots" id="r-dots"></div>
      <div class="cap" id="r-cap" aria-live="polite"><span id="r-chip" class="chip none"></span><p id="r-text"></p></div><div class="ropts" id="r-opts" hidden></div><div class="kend" id="r-end" hidden></div></div>
      <div class="deck" id="r-deck"><button id="r-hint" class="wide"><span>Podpowiedź</span></button><button id="r-show" class="wide"><span>Pokaż ruch</span></button></div>`; }
  const say = (chip, text, cls = "", prev = "") => { const c = $("#r-chip"), p = $("#r-text"); if (!p) return; c.textContent = chip; c.className = "chip" + (chip ? "" : " none") + (cls ? " " + cls : ""); p.innerHTML = (prev ? `<span class="rprev">${esc(prev)}</span>` : "") + esc(text); };
  async function start(arg) { const [id, mode, x] = parse(arg); stop(); const ids = id === "all" ? (await index()).map(r => r.id) : [id], ts = (await Promise.all(ids.map(i => tree(i).catch(() => null)))).filter(Boolean); if (!$("#rboard") || !ts.length) return;
    R = { mode, ts, chess: new Chess(), wait: true, k: 0, ok: 0, err: 0, items: [] }; R.b = playable($("#rboard"), { chess: R.chess, flip: () => !!R?.flip, can: () => !!R && !R.wait && !!R.cur, on: m => move(m), label: "Szachownica repertuaru", arrow: () => R?.arrow || [] });
    const t0 = ts[0];
    if (mode === "ucz") { const from = x != null && x !== "" ? +x : null, lines = from != null ? t0.lines.filter(l => l.includes(from)) : t0.lines; const fresh = lines.filter(l => ours(t0, l).some(n => !learned(t0, n))); R.items = (fresh.length ? fresh : lines).slice(0, 3).map(l => ({ t: t0, path: l })); }
    else if (mode === "powt") { for (const t of ts) for (const l of t.lines) { const d = ours(t, l).filter(n => due(t, n)).length; if (d) R.items.push({ t, path: l, d }); } R.items.sort((a, b) => b.d - a.d); const seen = new Set(); R.items = R.items.filter(it => { const k = ours(it.t, it.path).filter(n => due(it.t, n)).map(n => keyOf(it.t, n)).join(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10); }
    else if (mode === "spar") R.items = Array.from({ length: 5 }, () => ({ t: t0, spar: true }));
    else if (mode === "kara") R.items = t0.n.filter(n => n.t === "b").sort((a, b) => (b.q ?? 0) - (a.q ?? 0)).map(n => ({ t: t0, kara: n })).sort((a, b) => (due(a.t, kidOf(a)) ? 0 : 1) - (due(b.t, kidOf(b)) ? 0 : 1)).slice(0, 8);
    else if (mode === "plany") { const pool = ts.flatMap(t => t.lines.map(l => ({ t, path: l, plan: planOf(t, l.at(-1)) })).filter(x => x.plan)), uniq = [...new Map(pool.map(x => [x.plan, x])).values()]; R.items = shuffle(uniq).slice(0, 6).map(x => ({ ...x, quiz: true })); R.pool = uniq; const other = ts.length === 1 ? (await Promise.all((await index()).map(r => tree(r.id).catch(() => null)))).filter(Boolean) : ts; R.pool = [...new Map(other.flatMap(t => t.lines.map(l => planOf(t, l.at(-1))).filter(Boolean)).map(p => [p, p])).values()]; }
    $("#r-hint").onclick = () => hint(false); $("#r-show").onclick = () => hint(true);
    if (!R.items.length) return empty(id, mode); item(); }
  const kidOf = it => it.t.n[it.t.kids[it.kara.i].find(k => it.t.n[k].t === "ko")];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function empty(id, mode) { $("#r-deck").hidden = true; $("#r-cap").hidden = true; const e = $("#r-end"); e.innerHTML = `<h2>${mode === "powt" ? "Na dziś wszystko" : "Nic tu jeszcze nie ma"}</h2><p class="soft">${mode === "powt" ? "Nie masz ruchów do powtórki. Wróć jutro albo naucz się nowej linii." : "To drzewo nie ma jeszcze takich ćwiczeń."}</p><div class="btns"><a class="btn gold wide" href="${id === "all" ? "#trening" : `#repx-${id}-ucz`}">${id === "all" ? "Wróć" : "Ucz się nowej linii"}</a></div>`; e.hidden = false; }

  // Jedno ćwiczenie: linia, sparing, kara albo pytanie o plan.
  async function item() { const it = R.items[R.k]; if (!it) return done(); R.it = it; R.t = it.t; R.j = 0; R.cur = null; R.arrow = []; R.wrong = 0; R.newCount = 0; $("#r-end").hidden = true; $("#r-deck").hidden = false; $("#r-cap").hidden = false; $("#r-opts").hidden = true;
    $("#r-dots").innerHTML = R.items.map((_, k) => `<i class="${k < R.k ? "ok" : k === R.k ? "on" : ""}"></i>`).join(""); $("#r-count").textContent = `${R.k + 1}/${R.items.length}`; R.flip = R.t.side === "b";
    if (it.kara) { const b = it.kara, par = R.t.n[b.p]; R.path = [b.i]; let k = b.i; for (;;) { const nx = R.t.kids[k].find(x => ["ko", "kr"].includes(R.t.n[x].t)); if (nx == null) break; R.path.push(nx); k = nx; } R.chess.load(par.f); R.b.paint(null, { now: true }); $("#r-sub").textContent = shortName(nameOf(R.t, pathTo(R.t, b.p))); say("Przeciwnik", "Patrz, co zagra przeciwnik."); R.wait = true; const me = R; await nap(700); if (R !== me) return; return step(); }
    if (it.quiz) return quiz(it);
    R.path = it.spar ? [] : it.path; R.chess.reset(); R.b.paint(null, { now: true }); R.b.arrows([]); $("#r-sub").textContent = it.spar ? R.t.tytul : shortName(nameOf(R.t, it.path));
    say("", R.mode === "ucz" ? `Grasz ${R.t.side === "w" ? "białymi" : "czarnymi"}. Zagrasz każdy swój ruch od początku.` : `Grasz ${R.t.side === "w" ? "białymi" : "czarnymi"}.`); R.wait = true; const me = R; await nap(500); if (R === me) step(); }
  // Następny półruch w linii (w sparingu przeciwnik losuje odpowiedź według częstości w partiach klubowych).
  async function step() { if (!R || !$("#rboard")) return; const t = R.t, me = R; let i = R.path[R.j];
    if (R.it.spar && i == null) { const at = R.j ? R.path[R.j - 1] : 0, ks = t.kids[at].filter(k => t.n[k].t !== "x"); if (ks.length) { if (["o", "ko"].includes(t.n[ks[0]].t)) i = ks[0]; else { const w = ks.map(k => weight(t.n[k])), s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s; i = ks.find((k, n) => (r -= w[n]) <= 0) ?? ks[0]; } R.path.push(i); } }
    if (i == null) return finish(); const n = t.n[i];
    if (!["o", "ko"].includes(n.t)) { R.wait = true; R.cur = null; R.arrow = []; await nap(R.mode === "ucz" ? 520 : 330); if (R !== me) return; play(n); R.prev = ""; if (n.t === "b") say("Typowy błąd", `${label(t, n)}${n.q != null ? `: tak gra ${Math.round(n.q)}% graczy klubowych` : ""}. ${(n.a || "").replace(/^Typowy błąd[^.]*\.\s*/, "")} Ukarz go.`, "bad"); else if (n.t === "kr") say("Przeciwnik", `${label(t, n)}`); else { const txt = R.mode === "ucz" ? `${label(t, n)}${n.n ? " · " + shortName(OPIS.nazwa(n.n)) : ""}. ${n.c || n.a || ""}` : `${label(t, n)}${n.q != null ? ` · ${Math.round(n.q)}% partii` : ""}`; say("Przeciwnik", txt); R.prev = R.mode === "ucz" ? txt : ""; } R.j++; await nap(R.mode === "ucz" ? 200 : 60); if (R !== me) return; return step(); }
    R.cur = n; R.tries = 0; R.wait = false; const fresh = R.mode === "ucz" && !learned(t, n) && n.t === "o";
    if (fresh) { R.newCount++; R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Nowy ruch", `Zagraj ${label(t, n)}. ${n.c || n.a || ""}`, "ask", R.prev); }
    else { R.arrow = []; R.b.paint(null, { now: true }); say("Twój ruch", n.t === "ko" ? "Znajdź najlepszą odpowiedź." : R.mode === "ucz" ? "Ten ruch już znasz. Zagraj go." : "", "ask", R.mode === "ucz" ? R.prev : ""); } }
  function play(n) { const m = R.chess.move(n.s); if (!m) return; R.b.paint({ from: m.from, to: m.to }, { ms: 260 }); Snd.go(m.captured ? "take" : "tock"); }
  function move(m) { const n = R.cur, t = R.t; if (!n) return;
    if (m.san === n.s) { const fresh = R.mode === "ucz" && !learned(t, n) && n.t === "o"; R.cur = null; R.arrow = []; play(n);
      if (n.t === "o") grade(t, n, R.tries === 0, fresh); else if (n.t === "ko" && R.path[1] === n.i) grade(t, n, R.tries === 0, !card(t, n));
      if (R.tries === 0) R.ok++; if (R.mode !== "ucz" || !fresh) say("Dobrze", n.t === "ko" ? n.c || n.a || "" : "", "good");
      R.j++; R.wait = true; const me = R; setTimeout(() => R === me && step(), R.mode === "ucz" ? 280 : 160); return; }
    R.tries++; R.err++; Snd.go("bad"); R.b.paint(null, { now: true }); R.b.box.classList.remove("shake"); void R.b.box.offsetWidth; R.b.box.classList.add("shake");
    const trap = t.kids[n.p].map(k => t.n[k]).find(x => x.t === "x" && x.s === m.san), par = t.n[n.p];
    if (n.t === "o" && R.tries === 1 && learned(t, n)) grade(t, n, false);
    if (trap) { R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Pułapka!", `${m.san}? ${trap.c || trap.a || ""} Graj ${label(t, n)}.`, "bad"); return; }
    if (R.mode === "ucz" && !learned(t, n) || R.tries >= 2) { R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Nie ten ruch", `${n.t === "ko" ? "Najmocniej jest" : "W repertuarze gramy"} ${label(t, n)}. ${n.c || n.a || ""}`, "bad"); why(par.f, m.san, n); }
    else say("Nie ten ruch", "Spróbuj jeszcze raz.", "bad"); }
  // Ocena Stockfisha w telefonie: dlaczego Twój ruch jest gorszy od ruchu z repertuaru. Bez modelu językowego.
  async function why(fen, san, n) { if (typeof engine === "undefined" || engine.dead) return; const c = new Chess(fen), side = c.turn(); if (!c.move(san)) return; try { const r = await engine.ask(c.fen(), 11, true, 1, 500); if (!R || R.cur !== n) return; const v = r.m != null ? (r.m > 0 === (side === "w") ? 900 : -900) : (side === "w" ? r.cp : -r.cp), ref = n.e ? (n.e.m != null ? (n.e.m > 0 === (side === "w") ? 900 : -900) : side === "w" ? n.e.cp : -n.e.cp) : null;
      if (ref == null) return; const d = ref - v, p = $("#r-text"); if (!p) return; p.textContent += d >= 150 ? ` Po ${san} silnik daje ${OPIS.ocena(r)}: tracisz około ${(d / 100).toFixed(1).replace(".", ",")} pionka.` : d >= 50 ? ` ${san} jest słabsze o ${(d / 100).toFixed(1).replace(".", ",")} pionka.` : ` ${san} też jest grywalne, ale nie należy do tego repertuaru.`; } catch {} }
  function hint(show) { const n = R?.cur; if (!n) return; Snd.go("hint"); R.tries = Math.max(R.tries, 2); if (n.t === "o" && learned(R.t, n)) grade(R.t, n, false);
    if (show) { R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Ruch", `${label(R.t, n)}. ${n.c || n.a || ""}`); } else { R.b.tint([[n.u.slice(0, 2), "#f6c1509e"]]); say("Podpowiedź", `Rusz figurą z pola ${n.u.slice(0, 2)}.`); } }
  function finish() { const t = R.t, it = R.it, last = R.path.at(-1), e = $("#r-end"); R.cur = null; R.wait = true; Snd.go("good"); $("#r-deck").hidden = true;
    const plan = it.kara ? "" : planOf(t, last), nm = it.kara ? "" : shortName(nameOf(t, R.path));
    e.innerHTML = it.kara ? `<h2>Kara wymierzona</h2><p>${esc(it.kara.kara || "")}</p>` : `<h2>${R.err ? "Linia zagrana" : "Bez błędu"}</h2><p class="soft">${esc(nm)}${R.newCount ? ` · nowe ruchy: ${R.newCount}` : ""}</p>${plan ? `<p class="rplan"><b>Plan:</b> ${esc(plan)}</p>` : ""}`;
    e.innerHTML += `<div class="btns"><button class="btn gold wide" id="r-next">${R.k + 1 < R.items.length ? "Dalej" : "Zakończ"}</button>${Trener.on() ? `<button class="btn line wide" id="r-ask">Zapytaj trenera o tę pozycję</button>` : ""}</div>`;
    e.hidden = false; $("#r-next").onclick = () => { R.k++; R.err = 0; item(); }; const a = $("#r-ask"); if (a) a.onclick = () => Coach.open({ fen: R.chess.fen(), title: nm || t.tytul, ctx: `Repertuar: ${t.tytul} (${t.pod}). ${plan ? "Plan z kursu: " + plan : ""}`, run: () => Trener.ask(R.chess.fen(), "Wyjaśnij plan dla obu stron w tej pozycji i typowe błędy.", `Repertuar: ${t.tytul}`) }); }
  // Pytanie o plan: końcowa pozycja linii i trzy opisy planu do wyboru.
  function quiz(it) { R.chess.load(it.t.n[it.path.at(-1)].f); R.b.paint(null, { now: true }); R.b.arrows([]); R.wait = true; $("#r-deck").hidden = true; $("#r-sub").textContent = shortName(nameOf(it.t, it.path)); say("Pytanie", "Jaki plan pasuje do tej pozycji?");
    const same = [...new Set(it.t.lines.map(l => planOf(it.t, l.at(-1))).filter(p => p && p !== it.plan))], others = [...shuffle(same), ...shuffle(R.pool.filter(p => p !== it.plan && !same.includes(p)))].slice(0, 2), opts = shuffle([it.plan, ...others]), box = $("#r-opts"); box.innerHTML = opts.map((p, k) => `<button class="ropt" data-k="${k}">${esc(p)}</button>`).join(""); box.hidden = false;
    box.onclick = e => { const b = e.target.closest(".ropt"); if (!b || box.dataset.done) return; const ok = opts[+b.dataset.k] === it.plan; box.dataset.done = 1; b.classList.add(ok ? "ok" : "no"); [...box.children].forEach((x, k) => opts[k] === it.plan && x.classList.add("ok")); Snd.go(ok ? "good" : "bad"); ok ? R.ok++ : R.err++;
      say(ok ? "Dobrze" : "Nie ten plan", ok ? "Tak się gra w tej strukturze." : "Zaznaczyłem właściwy plan.", ok ? "good" : "bad"); const me = R; setTimeout(() => { if (R !== me) return; delete box.dataset.done; box.hidden = true; R.k++; item(); }, ok ? 1600 : 3200); }; }
  function done() { $("#r-deck").hidden = true; $("#r-cap").hidden = true; $("#r-opts").hidden = true; Snd.go("finale"); const e = $("#r-end"), id = R.ts.length > 1 ? "all" : R.t.id;
    e.innerHTML = `<h2>Koniec sesji</h2><p class="soft">Bez błędu: ${R.ok}, z poprawką: ${R.err}.</p><div class="btns"><a class="btn gold wide" href="${id === "all" ? "#trening" : `#rep-${id}`}">Wróć ${id === "all" ? "do treningu" : "do repertuaru"}</a></div>`; e.hidden = false; }
  function stop() { R = null; }
  // peek: dla testów, co trener teraz oczekuje (ruch albo plan w pytaniu).
  return { shelfBox, fill, home, trainView, start, stop, index, tree, busy: () => !!R?.cur, peek: () => R && { u: R.cur?.u, s: R.cur?.s, flip: !!R.flip, plan: R.it?.quiz ? R.it.plan : null, mode: R.mode, wait: R.wait } };
})();
