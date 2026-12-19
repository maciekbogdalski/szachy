"use strict";
// DEBIUTY. Lekcja leci jak film: ruchy suną po szachownicy, strzałki i pola tłumaczą plan, lektor czyta komentarz.
// W miejscach z pytaniem film staje i czeka na Twój ruch. Potem trening linii z powtórkami w rosnących odstępach,
// a Wasze partie są porównane z kursem: widać, gdzie zeszliście z teorii.
const Deb = (() => {
  const keysLine = () => `${{ nagrania: "Lektor ElevenLabs gotowy", elevenlabs: "Lektor ElevenLabs z kluczem w telefonie", system: "Czyta głos telefonu", off: "Lektor wyłączony" }[Lektor.mode()]}. ${Trener.on() ? `Trener ${Trener.name()} ${Lektor.keys().el ? "mówi głosem lektora" : "odpowiada tekstem"}.` : "Trener czeka na klucz."}`;
  document.addEventListener("lektor-gotowy", () => { const s = document.querySelector("#keys-open .sm"); if (s) s.textContent = keysLine(); });
  const COL = { G: "#2fae67", R: "#e5533b", B: "#3d8be0", Y: "#f6c150" }, NAG = { "!!": "brill", "!": "great", "?!": "inacc", "?": "mist", "??": "blund" };
  const KIND_NAME = { idea: "Idea", linia: "Linia", gambit: "Gambit", pulapka: "Pułapka" }, GAP = [1, 3, 7, 16, 35, 80], SPEEDS = [1, 1.25, 1.5, .75];
  const START_FEN = KURS_START, cache = {}, dayNo = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const fenOf = moves => { const c = new Chess(); for (const s of moves.replace(/\d+\.(\.\.)?/g, " ").split(/\s+/).filter(Boolean)) c.move(s); return c.fen(); };
  const kursOf = id => { if (cache[id]) return cache[id]; const c = KURSY.find(k => k.id === id); if (!c) return null; return (cache[id] = { ...c, keyFen: fenOf(c.key), lessons: c.lessons.map((L, n) => ({ ...L, n, lines: kursLinie(L) })) }); };
  const all = () => KURSY.map(k => kursOf(k.id));
  const moveNo = s => `${Math.ceil(s.ply / 2)}${s.color === "w" ? "." : "…"}`;
  const mark = nag => NAG[nag] ? kindMark(NAG[nag]) : nag === "!?" ? `<svg class="kind" viewBox="0 0 24 24" aria-hidden="true"><rect x=".8" y="1.8" width="22.400" height="22" rx="7.600" fill="#0000003d"/><rect x=".8" y=".5" width="22.400" height="22" rx="7.600" fill="#8a63d2"/><text x="12" y="16.700" text-anchor="middle" style="fill:#fff;font:850 14px Archivo,system-ui;font-stretch:84%">!?</text></svg>` : "";

  const track = L => kursTasma(L);
  const frameMs = f => (f.text ? 1500 + f.text.length * 58 : 650) + (f.boom ? 1400 : 0);
  const lessonMs = L => track(L).reduce((a, f) => a + frameMs(f), 0), clock = ms => { const s = Math.round(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };

  // POSTĘP: obejrzane lekcje i pudełka powtórek (Leitner: dobrze to dłuższa przerwa, pomyłka to powrót na start)
  const done = () => store.get("kurs-done", {}), srs = () => store.get("kurs-srs", {});
  const itemsOf = (c, side, n) => { const out = []; for (const L of c.lessons) { if (n != null && L.n !== n) continue; L.lines.forEach((x, li) => { for (const s of side === "both" ? ["w", "b"] : [side]) if (x.who.includes(s) && x.steps.some(t => t.san && t.color === s)) out.push({ key: `${c.id}:${s}:${L.n}:${li}`, c, L, li, x, side: s }); }); } return out; };
  const dueOf = items => { const S = srs(), d = dayNo(); return { due: items.filter(i => S[i.key] && S[i.key].d <= d), fresh: items.filter(i => !S[i.key]), next: Math.min(...items.map(i => S[i.key]?.d ?? 1e9)) }; };
  const allItems = () => all().flatMap(c => itemsOf(c, "both"));

  // WASZE PARTIE: najdłuższa wspólna droga z którąkolwiek linią kursu i miejsce, gdzie partia z niej zeszła
  function ours(c) { const lines = c.lessons.flatMap(L => L.lines.map(x => ({ L, sans: x.steps.filter(s => s.san).map(s => s.san), x }))), out = [];
    for (const g of games) { if (!g.san?.length) continue; let best = 0, at = []; for (const l of lines) { let k = 0; while (k < l.sans.length && k < g.san.length && l.sans[k] === g.san[k]) k++; if (k > best) { best = k; at = [l]; } else if (k === best && k) at.push(l); }
      if (best < 4) continue; const theory = [...new Set(at.filter(l => l.sans.length > best).map(l => l.sans[best]))], played = g.san[best];
      out.push({ g, depth: best, played, theory, L: at[0].L, end: best >= g.san.length || !theory.length }); }
    return out.sort((a, b) => (b.g.d > a.g.d ? 1 : -1)); }
  const plyTxt = (k, san) => `${Math.floor(k / 2) + 1}${k % 2 ? "…" : "."}${san}`;

  // EKRAN: półka w Treningu
  function shelf() { const it = allItems(), q = dueOf(it), d = done();
    const cover = c => { const n = c.lessons.length, seen = c.lessons.filter(L => d[c.id + ":" + L.n]).length, mine = ours(c).length, min = Math.round(c.lessons.reduce((a, L) => a + lessonMs(L), 0) / 6e4);
      return `<a class="cover" href="#kurs-${c.id}" style="--tone:${c.tone}"><span class="c-board">${board(c.keyFen, { mini: true })}</span><span class="c-txt"><b>${esc(c.name)}</b><span class="sm">${esc(c.sub)}</span><span class="sm soft">${n} lekcji, ${min} min${mine ? `, Wasze partie: ${mine}` : ""}</span><i class="c-bar"><i style="width:${(seen / n) * 100}%"></i></i></span></a>`; };
    const traps = all().flatMap(c => c.lessons.filter(L => L.k === "pulapka").map(L => ({ c, L })));
    return `<section class="top deb"><h1>Debiuty</h1><p class="soft">Wasze repertuary i biblioteka wszystkich debiutów to pełne drzewa wariantów, w których grasz każdy swój ruch. Lekcje z lektorem opowiadają historię i idee debiutów.</p></section>${Rep.shelfBox()}${Rep.libBox()}<h2 class="shelf-h">Lekcje z lektorem</h2>
      ${q.due.length ? `<div class="ask due"><span><b>Do powtórki: ${pl(q.due.length, "linia", "linie", "linii")}</b><span class="sm">Najlepiej dziś, póki pamiętasz.</span></span><a class="btn dark" href="#cwicz-due">Powtórz</a></div>` : ""}
      <div class="shelf" role="list">${all().map(cover).join("")}</div>
      <section><h2>Pułapki</h2><p class="sm soft">Każda z odpowiedzią, jak się w nią nie dać złapać.</p><div class="traps">${traps.map(({ c, L }) => `<a href="#lekcja-${c.id}-${L.n}" style="--tone:${c.tone}"><span>${esc(L.t)}</span><span class="sm soft">${esc(c.name)}</span></a>`).join("")}</div></section>`; }

  // EKRAN: kurs
  function course(id) { const c = kursOf(id); if (!c) return `<section class="top"><h1>Nie ma takiego kursu</h1><p><a href="#debiuty">Wróć do debiutów</a></p></section>`;
    const d = done(), next = c.lessons.find(L => !d[c.id + ":" + L.n]) ?? c.lessons[0], mine = ours(c), w = dueOf(itemsOf(c, "w")), b = dueOf(itemsOf(c, "b"));
    const sideBtn = (s, q, label) => { const n = q.due.length, f = q.fresh.length; return `<a class="btn line side-go" href="#cwicz-${c.id}-${s}"><span>${label}</span><span class="sm soft">${n ? `do powtórki ${n}` : f ? `nowe linie: ${f}` : q.next < 1e9 ? `powtórka ${q.next - dayNo() <= 1 ? "jutro" : "za " + (q.next - dayNo()) + " dni"}` : ""}</span></a>`; };
    const row = L => { const k = c.id + ":" + L.n, who = L.who === "b" ? "b" : "w"; return `<a class="lesson-row${d[k] ? " ok" : ""}" href="#lekcja-${c.id}-${L.n}"><i>${d[k] ? icon("M5 12.500l4.500 4.500L19 7") : L.n + 1}</i><span><b>${esc(L.t)}</b><span class="sm soft">${KIND_NAME[L.k]}, ${clock(lessonMs(L))}${L.lines.length > 1 ? `, ${pl(L.lines.length, "linia", "linie", "linii")}` : ""}</span></span>${L.who === "wb" ? "<span></span>" : `<svg viewBox="0 0 100 100" role="img" aria-label="Dla ${who === "w" ? "białych" : "czarnych"}"><use href="#${who}k"/></svg>`}</a>`; };
    const game = o => { const g = o.g, w = NAMES[g.w], bl = NAMES[1 - g.w], who = NAMES[mover(g, o.depth)]; return `<button class="our" data-game="${esc(g.id)}" data-ply="${o.depth}"><span class="sm soft">${day(g.d)}</span><span><b>${esc(w)} – ${esc(bl)}</b><span class="sm">${o.end ? `Zgodnie z kursem przez ${pl(Math.ceil(o.depth / 2), "ruch", "ruchy", "ruchów")}, do końca linii.` : `Zgodnie z kursem przez ${pl(Math.floor(o.depth / 2), "ruch", "ruchy", "ruchów")}. Potem ${esc(who)}: <b>${plyTxt(o.depth, o.played)}</b>, a w kursie ${o.theory.map(s => `<b>${plyTxt(o.depth, s)}</b>`).join(" albo ")}.`}</span></span>${icon(I.next)}</button>`; };
    return `<div class="khead" style="--tone:${c.tone}"><div class="bar"><a href="#debiuty" aria-label="Wróć do debiutów">${icon(I.back)}</a><span></span><span></span></div>
      <div class="kt"><div><h1>${esc(c.name)}</h1><p class="kt-sub">${esc(c.sub)}</p></div><span class="kt-board">${board(c.keyFen, { mini: true })}</span></div><p class="kt-pitch">${esc(c.pitch)}</p></div>
      <section class="tight"><a class="btn gold wide" href="#lekcja-${c.id}-${next.n}">${d[c.id + ":" + next.n] ? "Obejrzyj od początku" : next.n ? "Dalej: " + esc(next.t) : "Zacznij: " + esc(next.t)}</a><div class="two-go">${sideBtn("w", w, "Trenuj białymi")}${sideBtn("b", b, "Trenuj czarnymi")}</div></section>
      <section><h2>Lekcje</h2><div class="lessons">${c.lessons.map(row).join("")}</div></section>
      ${mine.length ? `<section><h2>Wasze partie w tym debiucie</h2><p class="sm soft">Gdzie zeszliście z kursu. Stuknij, żeby otworzyć partię w tym miejscu.</p><div class="ours">${mine.map(game).join("")}</div></section>` : ""}
      <section class="foot"><p class="sm soft">Linie sprawdzone silnikiem Stockfish. Źródła: Wikipedia, Lichess, chess.com i książki o debiutach.</p></section>`; }

  // LEKTOR. Polski głos z telefonu; ruchy czytane po polsku ("skoczek bije f7, szach").
  const sayMove = s => kursRuch(s.san);
  const lektor = () => Lektor.on() && Lektor.mode() !== "off", speed = () => store.get("tempo-lekcji", 1);
  const hush = () => Lektor.stop();
  const speak = (text, lead = 0) => Lektor.say(text, { speed: speed(), onChar: i => sung(i - lead) });

  // ODTWARZACZ LEKCJI
  let P = null; const nap = ms => new Promise(f => setTimeout(f, ms));
  function lessonView(id, n) { const c = kursOf(id), L = c?.lessons[n]; if (!L) return course(id); const T = track(L);
    return `<div class="fit lesson" style="--tone:${c.tone}"><div class="bar two"><a href="#kurs-${c.id}" aria-label="Wróć do kursu">${icon(I.back)}</a><div><b>${esc(L.t)}</b><span class="sm soft">${esc(c.name)}, lekcja ${n + 1} z ${c.lessons.length}</span></div><span><button id="k-speed" class="pill" aria-label="Tempo lekcji">${String(speed()).replace(".", ",")}×</button></span></div>
      <div class="lstage"><div id="kboard"></div><button class="kposter" id="k-start"><span class="kp-play">${icon(I.play)}</span><b>${esc(L.t)}</b><span class="sm">${KIND_NAME[L.k]}, ${clock(lessonMs(L))}${T.some(f => f.ask) ? `, ${pl(T.filter(f => f.ask).length, "pytanie", "pytania", "pytań")} do Ciebie` : ""}</span></button><div class="stamp" id="k-stamp" hidden></div></div>
      <div class="tl" id="k-tl" aria-label="Postęp lekcji">${T.map((f, i) => `<i data-i="${i}" class="${f.ask ? "q" : ""}${f.boom ? " x" : ""}${f.back ? " b" : ""}${f.text ? "" : " s"}"></i>`).join("")}</div>
      <div class="cap" id="k-cap" aria-live="polite"><span id="k-chip" class="chip"></span><p id="k-text"></p></div><div class="kask"><button class="pill" id="k-coach">${icon(COACH)}Zapytaj trenera o tę pozycję</button></div>
      <div class="kend" id="k-end" hidden></div></div>
      <div class="deck" id="k-deck"><button id="k-first" aria-label="Od początku">${icon(I.first)}</button><button id="k-prev" aria-label="Krok wstecz">${icon(I.back)}</button><button id="k-play" class="wide" aria-label="Odtwarzaj">${icon(I.play)}</button><button id="k-next" aria-label="Krok dalej">${icon(I.next)}</button><button id="k-voice" aria-label="Lektor" aria-pressed="${lektor()}">${icon(VOICE)}</button></div>`; }
  const VOICE = "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.600 7.600 0 0 1 0 11", COACH = "M4 5h16v11H9l-5 4zM8 9.500h8M8 12.500h5";

  function startLesson(id, n) { stop(); const c = kursOf(id), L = c?.lessons[n]; if (!L) return; const box = $("#kboard");
    P = { c, L, T: track(L), i: 0, play: false, run: 0, solved: new Set(), asking: null, flip: null, chess: new Chess() };
    P.b = playable(box, { chess: P.chess, flip: () => !!P?.flip, can: () => !!P?.asking, on: m => answer(m), label: "Szachownica lekcji" }); P.fx = document.createElement("div"); P.fx.className = "lx"; box.append(P.fx);
    show(0, { now: true }); paintPlay(); caption({ text: "" }, ""); Trener.boot();
    setTimeout(() => P?.L === L && Lektor.warm(P.T.flatMap(f => [f.ask ? kursPytanie(f) : kursMowa(f).text, ...(f.alt || []).map(a => "Też dobrze. " + kursGlos(a.text))]).filter(Boolean)), 600); }
  const whoOf = f => P.L.lines[f.li].who;
  function show(i, o = {}) { const f = P.T[i], prev = P.T[i - 1], b = P.b; P.i = i; const fl = whoOf(f) === "b"; if (P.flip !== fl) { P.flip = fl; b.flip(fl); }
    const fwd = o.anim && f.san && prev && i === P.shown + 1, ms = b.set(f.fen, o.now ? { now: true } : fwd ? { mv: { from: f.from, to: f.to }, ms: 330 } : { ms: 240 }); P.shown = i;
    let lm = null; for (let k = i; k >= 0 && P.T[k].li === f.li; k--) if (P.T[k].san) { lm = P.T[k]; break; } if (f.back) lm = null;
    b.tint(lm ? [[lm.from, "#f6c15080"], [lm.to, "#f6c150a6"]] : []); b.arrows([]); rings([]);
    const after = () => { if (P?.i !== i) return; b.arrows(f.cal.map(a => ({ from: a.s.slice(0, 2), to: a.s.slice(2), c: COL[a.c], w: .15, a: .85 }))); rings(f.csl); };
    o.now || !ms ? after() : setTimeout(after, ms * .8);
    if (f.nag && f.san) { b.box.classList.toggle("pop", !!fwd); b.tag(f.to, mark(f.nag), fwd ? ms * .7 : 0, fwd && ["!!", "!", "??"].includes(f.nag) ? COL[f.nag === "??" ? "R" : "B"] : ""); } else b.tag(null);
    if (fwd && !o.quiet) Snd.go(f.captured ? "take" : "tock"); if (fwd && f.boom) setTimeout(() => P?.i === i && boom(f), ms + 120);
    caption(f.text || !f.san ? f : { text: run_(i) }, f.san ? moveNo(f) + f.san + (f.nag || "") : f.back ? "↺" : "", null, !f.text && !!f.san); paintTl(); return ms; }
  const run_ = i => { const f = P.T[i], out = []; for (let k = i; k >= 0 && P.T[k].li === f.li && !P.T[k].back; k--) if (P.T[k].san) out.unshift(P.T[k]); return out.slice(-8).map((s, k) => (s.color === "w" || k === 0 ? moveNo(s) : "") + s.san).join(" "); };
  function rings(list) { if (!P?.fx) return; P.fx.innerHTML = list.map(a => { const x = a.s.charCodeAt(0) - 97, y = 8 - a.s[1], [u, v] = P.flip ? [7 - x, 7 - y] : [x, y]; return `<i class="sqring" style="left:${u * 12.5}%;top:${v * 12.5}%;--c:${COL[a.c]}"></i>`; }).join(""); }
  // Napis trenera na żywo: dopisuje tylko nowe słowa, istniejące zostają (bez przerysowania całego napisu).
  function captionLive(chip, text) { const t = $("#k-text"), c = $("#k-chip"); if (!t) return; if (c.textContent !== chip) { c.textContent = chip; c.className = "chip"; } if (t.dataset.live !== "1") { t.dataset.live = "1"; t.innerHTML = ""; t.className = "read"; t.closest(".cap").classList.remove("asking"); }
    const words = text.split(" "); words.forEach((w0, k) => { const w = w0 + (k < words.length - 1 ? " " : ""), el = t.children[k]; if (el) { if (el.textContent !== w) el.textContent = w; } else { const s = document.createElement("span"); s.style.setProperty("--d", "0ms"); s.textContent = w; t.append(s); } }); while (t.children.length > words.length) t.lastChild.remove(); }
  function caption(f, chip, ask, quick) { const t = $("#k-text"), c = $("#k-chip"); if (!t) return; delete t.dataset.live; t.parentElement.classList.toggle("quick", !!quick); c.textContent = chip; c.className = "chip" + (ask ? " ask" : "") + (chip ? "" : " none"); const text = ask || f.text || ""; P && (P.words = text);
    t.innerHTML = text.split(" ").map((w, k) => `<span style="--d:${k * 42}ms">${esc(w)} </span>`).join(""); t.className = lektor() && P?.play ? "talk" : "read"; t.closest(".cap").classList.toggle("asking", !!ask); }
  function sung(at) { const t = $("#k-text"); if (!t || !P) return; let n = 0; for (const s of t.children) { s.classList.toggle("said", n <= at); n += s.textContent.length; } }
  function paintTl() { const tl = $("#k-tl"); if (!tl || !P) return; [...tl.children].forEach((e, k) => e.classList.toggle("on", k <= P.i)); }
  function paintPlay() { const b = $("#k-play"); if (!b) return; b.innerHTML = icon(P?.play ? I.pause : I.play); b.setAttribute("aria-label", P?.play ? "Pauza" : "Odtwarzaj"); $("#k-prev").disabled = !P || P.i === 0; $("#k-next").disabled = !P || P.i >= P.T.length - 1; $("#k-first").disabled = !P || P.i === 0; }
  async function dwell(f, me) { const sp = speed(), m = kursMowa(f); for (let k = 1; k <= 2; k++) { const nx = P.T[P.i + k]; if (nx) Lektor.prefetch(nx.ask ? kursPytanie(nx) : kursMowa(nx).text, sp); }
    if (lektor() && m.text) { await nap(260 / sp); if (me !== P?.run) return; if (await speak(m.text, m.lead)) { await nap(380 / sp); return; } if (me !== P?.run) return; }
    await nap(frameMs(f) / sp); }
  async function run() { if (!P) return; const me = ++P.run; P.play = true; paintPlay(); $("#k-text") && ($("#k-text").className = lektor() ? "talk" : "read");
    while (P && P.play && me === P.run) { await dwell(P.T[P.i], me); if (!P || me !== P.run || !P.play) return; if (P.i >= P.T.length - 1) return finish();
      const nx = P.T[P.i + 1]; if (nx.ask && !P.solved.has(P.i + 1)) return askAt(P.i + 1); show(P.i + 1, { anim: true }); } }
  const pause = () => { if (!P) return; P.play = false; P.run++; hush(); paintPlay(); $("#k-text")?.classList.replace("talk", "read"); };
  function seek(i, anim) { if (!P) return; const was = P.play; pause(); cancelAsk(); $("#k-end").hidden = true; show(Math.max(0, Math.min(P.T.length - 1, i)), { anim }); paintPlay(); if (was) run(); }

  // Pytanie: pozycja sprzed ruchu, uczeń sam gra. Druga pomyłka pokazuje strzałkę.
  function askAt(i) { const f = P.T[i]; pause(); show(i - 1); P.asking = { i, tries: 0 }; P.chess.load(P.T[i - 1].fen); P.b.tint([]); const side = f.color === "w" ? "białych" : "czarnych";
    caption(f, "Twój ruch", f.ask === true ? `Ruch ${side}. Znajdź go sam.` : f.ask); $("#k-deck").classList.add("asking"); deckAsk(true); Snd.go("hint"); speak(kursPytanie(f)); Trener.warm(P.T[i - 1].fen); }
  function deckAsk(on) { const d = $("#k-deck"); if (!d) return; d.classList.toggle("asking", on); $("#k-play").innerHTML = on ? "<span>Pokaż</span>" : icon(P?.play ? I.pause : I.play); $("#k-next").innerHTML = on ? "<span>Podpowiedź</span>" : icon(I.next); $("#k-next").disabled = false; }
  function cancelAsk() { if (!P?.asking) return; P.asking = null; deckAsk(false); }
  async function answer(m) { const a = P?.asking; if (!a) return; const f = P.T[a.i], alt = f.alt?.find(x => x.san === m.san || x.san === m.san.replace(/[+#]/g, ""));
    if (m.san === f.san) return solved(a, true);
    if (alt) { P.asking = null; deckAsk(false); P.chess.move(m.san); P.b.set(P.chess.fen(), { mv: { from: m.from, to: m.to }, ms: 260 }); caption(f, "Też dobrze", alt.text); Snd.go("hint"); speak("Też dobrze. " + kursGlos(alt.text)); await nap(2600 / speed()); if (!P || P.i !== a.i - 1) return; P.b.set(P.T[a.i - 1].fen, { ms: 260 }); await nap(420); P.asking = a; return solved(a, false); }
    a.tries++; Snd.go("bad"); P.b.set(P.T[a.i - 1].fen, { ms: 220 }); P.b.box.classList.remove("shake"); void P.b.box.offsetWidth; P.b.box.classList.add("shake"); P.b.tint([[m.to, "#e5533b99"]]); setTimeout(() => P?.asking === a && P.b.tint(a.tries > 1 ? [[f.from, "#f6c150b0"]] : []), 520);
    if (a.tries > 1) { P.b.arrows([{ from: f.from, to: f.to, c: COL.Y, w: .17 }]); caption(f, "Twój ruch", "Zagraj ruch ze strzałki."); } else { caption(f, "Spróbuj jeszcze", "Nie ten ruch. Spróbuj jeszcze raz."); coachWhy(P.T[a.i - 1].fen, m.san, f, () => P?.asking === a && a.tries === 1, (chip, t, live) => (live ? captionLive(chip, t) : caption(f, chip, t))); } }
  // Trener po złym ruchu: co przeoczyłeś, bez zdradzania odpowiedzi; czyta lektor
  // Trener po złym ruchu: co przeoczyłeś, bez zdradzania odpowiedzi. Tekst rośnie na ekranie, lektor czyta pełne zdania.
  function coachWhy(fen, san, f, still, show) { if (!Trener.on()) return; Lektor.unlock(); show("Trener", "Nie ten ruch. Trener patrzy, co tu przeoczyłeś…"); const lesson = P ? `Lekcja: ${P.c.name}, ${P.L.t}. Komentarz z kursu do tej pozycji: ${f.text}` : Q?.it ? `Trening linii z kursu: ${Q.it.L.t}.` : "";
    let tk = null, read = null; const put = smoother(t => { if (still()) show("Trener", t, true); }); Trener.why(fen, san, f.san, lesson, (t, fin) => { if (!still()) { tk?.stop(); return; } put(t, fin); if (!tk) { tk = Lektor.talk({ speed: speed() }); read = Lektor.feed(tk); } read(t, fin); }).catch(() => { tk?.end(); still() && show("Spróbuj jeszcze", "Nie ten ruch. Spróbuj jeszcze raz."); }); }
  async function hint() { const a = P?.asking; if (!a) return; const f = P.T[a.i]; a.tries = Math.max(a.tries, 1); P.b.tint([[f.from, "#f6c150b0"]]); caption(f, "Podpowiedź", `Rusz ${f.piece === "p" ? "pionkiem" : { n: "skoczkiem", b: "gońcem", r: "wieżą", q: "hetmanem", k: "królem" }[f.piece]} z pola ${f.from}.`); }
  async function solved(a, mine) { const i = a.i, f = P.T[i]; P.asking = null; P.solved.add(i); deckAsk(false); P.b.pick(null); if (mine) { Snd.go("good"); burst(f.to, a.tries ? "#f6c150" : "#2fae67"); stamp(a.tries ? "Dobrze" : "Brawo!", "ok"); } show(i, { anim: true, quiet: !mine ? false : true }); if (mine) Snd.go(f.captured ? "take" : "tock"); await nap(700); if (P && P.i === i) run(); }
  function stamp(text, kind) { const s = $("#k-stamp"); if (!s) return; s.textContent = text; s.className = "stamp " + kind; s.hidden = false; s.style.animation = "none"; void s.offsetWidth; s.style.animation = ""; clearTimeout(s.t); s.t = setTimeout(() => { s.hidden = true; }, kind === "boom" ? 2600 : 1200); }
  function burst(sq, color, n = 16) { if (!P || still()) return; const box = P.b.box, w = box.clientWidth / 8, x = sq.charCodeAt(0) - 97, y = 8 - sq[1], [u, v] = P.flip ? [7 - x, 7 - y] : [x, y];
    for (let k = 0; k < n; k++) { const p = document.createElement("i"), t = Math.random() * 6.28, r = w * (.8 + Math.random() * 1.8); p.className = "spark"; p.style.cssText = `left:${(u + .5) * w}px;top:${(v + .5) * w}px;background:${k % 3 ? color : "#fff"};z-index:6`; box.append(p); p.animate([{ transform: "translate(-50%,-50%) scale(1)", opacity: 1 }, { transform: `translate(${Math.cos(t) * r}px,${Math.sin(t) * r}px) rotate(${t * 120}deg) scale(.2)`, opacity: 0 }], { duration: 650 + Math.random() * 450, easing: "cubic-bezier(.1,.7,.3,1)" }).onfinish = () => p.remove(); } }
  function boom(f) { const c = new Chess(f.fen), mate = c.in_checkmate(), side = c.turn(), king = Object.entries(placing(f.fen)).find(([, p]) => p === (side === "w" ? "K" : "k"))?.[0];
    P.b.box.classList.remove("shake"); void P.b.box.offsetWidth; P.b.box.classList.add("shake"); Snd.go(mate ? "finale" : "good"); if (mate && king) { P.b.tint([[f.from, "#f6c15080"], [f.to, "#f6c150a6"], [king, "#e5533bcc"]]); burst(king, "#e5533b", 26); } else burst(f.to, "#f6c150", 22); stamp(f.boom === true ? (mate ? "Mat!" : "Pułapka!") : f.boom, "boom"); }
  function finish() { if (!P) return; pause(); const { c, L } = P, d = done(); d[c.id + ":" + L.n] = 1; store.set("kurs-done", d); const nx = c.lessons[L.n + 1], side = L.who === "b" ? "b" : "w", e = $("#k-end");
    e.innerHTML = `<h2>Zapamiętaj</h2><ul>${(L.sum || []).map(s => `<li>${esc(s)}</li>`).join("")}</ul><div class="btns">${nx ? `<a class="btn gold wide" href="#lekcja-${c.id}-${nx.n}">Dalej: ${esc(nx.t)}</a>` : `<a class="btn gold wide" href="#kurs-${c.id}">Koniec kursu. Wróć do listy</a>`}<a class="btn line wide" href="#cwicz-${c.id}-${side}-${L.n}">Przećwicz tę lekcję</a><button class="btn line wide" id="k-again">Obejrzyj jeszcze raz</button></div>`;
    e.hidden = false; Snd.go("good"); setTimeout(() => e.scrollIntoView?.({ behavior: still() ? "auto" : "smooth", block: "nearest" }), 200); }

  // TRENING LINII: grasz swoje ruchy, przeciwnik odpowiada według kursu. Bez pomyłki linia wraca później, z pomyłką jutro.
  let Q = null;
  function drillView(arg) { const [id, side, n] = arg.split("-"), c = id === "due" ? null : kursOf(id), title = id === "due" ? "Powtórka" : c ? c.name : "";
    return `<div class="fit drill" style="--tone:${c?.tone ?? "#3f8063"}"><div class="bar two"><a href="${c ? "#kurs-" + c.id : "#debiuty"}" aria-label="Wróć">${icon(I.back)}</a><div><b>${esc(title)}</b><span class="sm soft" id="q-sub">Trening linii</span></div><span><b id="q-count" class="qc"></b></span></div>
      <div class="lstage"><div id="qboard"></div><div class="stamp" id="q-stamp" hidden></div></div><div class="qdots" id="q-dots"></div>
      <div class="cap" id="q-cap" aria-live="polite"><span id="q-chip" class="chip"></span><p id="q-text"></p></div><div class="kend" id="q-end" hidden></div></div>
      <div class="deck" id="q-deck"><button id="q-hint" class="wide"><span>Podpowiedź</span></button><button id="q-show" class="wide"><span>Pokaż ruch</span></button></div>`; }
  function startDrill(arg) { stop(); const [id, side, n] = arg.split("-"); let items;
    if (id === "due") { const q = dueOf(allItems()); items = q.due.length ? q.due : []; } else { const c = kursOf(id); if (!c) return; const one = n != null && n !== "", it = itemsOf(c, side === "b" ? "b" : "w", one ? +n : null), q = dueOf(it); items = one || n === "" ? it : [...q.due, ...q.fresh.slice(0, Math.max(3, 6 - q.due.length))]; }
    Q = { items, k: 0, again: [], ok: 0, chess: new Chess(), flip: false, wait: false }; Q.b = playable($("#qboard"), { chess: Q.chess, flip: () => !!Q?.flip, can: () => !!Q && !Q.wait && !!Q.it, on: m => qMove(m), label: "Szachownica treningu" }); Q.fx = document.createElement("div"); Q.fx.className = "lx"; Q.b.box.append(Q.fx);
    if (!items.length) return qEmpty(id, side); Trener.boot(); qLine(); }
  function qEmpty(id, side) { const c = kursOf(id), q = c ? dueOf(itemsOf(c, side === "b" ? "b" : "w")) : dueOf(allItems()), e = $("#q-end"); $("#q-deck").hidden = true; $("#q-cap").hidden = true;
    e.innerHTML = `<h2>Na dziś wszystko</h2><p class="soft">${q.next < 1e9 ? `Następna powtórka ${q.next - dayNo() <= 1 ? "jutro" : "za " + pl(q.next - dayNo(), "dzień", "dni", "dni")}.` : "Najpierw obejrzyj lekcje."} Powtórki w odstępach utrwalają linie najlepiej.</p><div class="btns">${c ? `<a class="btn gold wide" href="#cwicz-${c.id}-${side}-">Przećwicz wszystkie linie mimo to</a>` : ""}<a class="btn line wide" href="${c ? "#kurs-" + c.id : "#trening"}">Wróć</a></div>`; e.hidden = false; }
  function qLine() { const it = Q.items[Q.k]; if (!it) return qDone(); Q.it = it; Q.m = it.x.steps.filter(s => s.san); Q.j = 0; Q.err = 0; Q.tries = 0; Q.flip = it.side === "b"; Q.chess.reset(); Q.b.paint(null, { now: true }); Q.b.arrows([]); Q.b.tag(null); Q.fx.innerHTML = "";
    $("#q-sub").textContent = it.L.t; $("#q-count").textContent = `${Q.k + 1}/${Q.items.length}`; $("#q-dots").innerHTML = Q.items.map((_, k) => `<i class="${k < Q.k ? "ok" : k === Q.k ? "on" : ""}"></i>`).join(""); $("#q-end").hidden = true; $("#q-deck").hidden = false; $("#q-cap").hidden = false; qStep(true); }
  async function qStep(first) { const it = Q.it, s = Q.m[Q.j]; if (!s) return qWin(); if (s.color !== it.side) { Q.wait = true; qSay("", "Gra przeciwnik."); await nap(first ? 380 : 420); if (!Q || Q.it !== it) return; Q.chess.move(s.san); Q.b.paint({ from: s.from, to: s.to }, { ms: 300 }); Snd.go(s.captured ? "take" : "tock"); Q.j++; Q.wait = false; return qStep(); }
    Q.tries = 0; Trener.warm(Q.chess.fen()); qSay("Twój ruch", s.ply <= 2 ? `Grasz ${it.side === "w" ? "białymi" : "czarnymi"}. Zagraj ruch z kursu.` : "Twój ruch. Co gra się tu według kursu?"); }
  function qSay(chip, text) { const c = $("#q-chip"), t = $("#q-text"); if (!t) return; c.textContent = chip; c.className = "chip" + (chip === "Twój ruch" ? " ask" : "") + (chip ? "" : " none"); t.textContent = text; }
  async function qMove(m) { const s = Q.m[Q.j], alt = s.alt?.find(x => x.san === m.san);
    if (m.san === s.san || alt) { Q.chess.move(s.san); if (alt && m.san !== s.san) { qSay("Też dobrze", `W tej linii gramy ${s.san}.`); Q.chess.undo(); Q.chess.move(s.san); } Q.b.paint({ from: s.from, to: s.to }, { ms: 220 }); Snd.go(s.captured ? "take" : "tock"); if (s.nag && s.nag[0] === "!") Q.b.tag(s.to, mark(s.nag), 150); else Q.b.tag(null); Q.j++; return qStep(); }
    Q.err++; Q.tries++; Snd.go("bad"); Q.b.paint(null, { ms: 220 }); const box = Q.b.box; box.classList.remove("shake"); void box.offsetWidth; box.classList.add("shake");
    if (Q.tries > 1) { Q.b.arrows([{ from: s.from, to: s.to, c: COL.Y, w: .17 }]); qSay("Twój ruch", "Zagraj ruch ze strzałki."); } else { Q.b.tint([[s.from, "#f6c150b0"]]); qSay("Spróbuj jeszcze", "Nie ten ruch. Podświetliłem figurę, którą się tu gra."); const it = Q.it, j = Q.j; coachWhy(Q.chess.fen(), m.san, s, () => Q?.it === it && Q.j === j && Q.tries === 1, (c, t) => qSay(c, t + (c === "Trener" ? " Podświetliłem figurę, którą się tu gra." : ""))); } }
  function qHint() { const s = Q?.m?.[Q.j]; if (!s || !Q.it || Q.wait) return; Q.err++; Q.tries = Math.max(Q.tries, 1); Q.b.tint([[s.from, "#f6c150b0"]]); qSay("Podpowiedź", `Rusz ${s.piece === "p" ? "pionkiem" : { n: "skoczkiem", b: "gońcem", r: "wieżą", q: "hetmanem", k: "królem" }[s.piece]} z pola ${s.from}.`); }
  function qShow() { const s = Q?.m?.[Q.j]; if (!s || !Q.it || Q.wait) return; Q.err++; Q.tries = 2; Q.b.arrows([{ from: s.from, to: s.to, c: COL.Y, w: .17 }]); qSay("Twój ruch", "Zagraj ruch ze strzałki."); }
  function qWin() { const it = Q.it, S = srs(), was = S[it.key], box = Q.err ? 0 : Math.min((was?.b ?? -1) + 1, GAP.length - 1); S[it.key] = { b: box, d: dayNo() + (Q.err ? 1 : GAP[box]) }; store.set("kurs-srs", S); Q.it = null;
    if (!Q.err) { Q.ok++; Snd.go("good"); const last = Q.m.at(-1); burst2(last.to); stamp2(Q.items.length - 1 === Q.k ? "Komplet!" : "Bez pomyłki"); } else if (!Q.again.includes(it)) { Q.again.push(it); Q.items.push(it); }
    const last = it.x.steps.filter(s => s.text).at(-1); qSay(Q.err ? "Z pomyłką" : "Linia opanowana", last?.text ? last.text : it.L.sum?.[0] ?? ""); $("#q-deck").hidden = true; const e = $("#q-end"); e.innerHTML = `<div class="btns"><button class="btn gold wide" id="q-next">${Q.k + 1 < Q.items.length ? "Następna linia" : "Zakończ"}</button></div>`; e.hidden = false; }
  function stamp2(t) { const s = $("#q-stamp"); if (!s) return; s.textContent = t; s.className = "stamp ok"; s.hidden = false; s.style.animation = "none"; void s.offsetWidth; s.style.animation = ""; setTimeout(() => (s.hidden = true), 1200); }
  function burst2(sq) { if (!Q || still()) return; const p = P; P = { b: Q.b, flip: Q.flip }; burst(sq, "#2fae67"); P = p; }
  function qDone() { const n = new Set(Q.items).size, e = $("#q-end"); $("#q-deck").hidden = true; qSay("Koniec", ""); $("#q-cap").hidden = true; Snd.go("finale");
    e.innerHTML = `<h2>${Q.ok === Q.items.length ? "Wszystko bez pomyłki" : "Trening skończony"}</h2><p class="soft">${pl(n, "linia", "linie", "linii")}, bez pomyłki ${Q.ok}. Linie z pomyłką wrócą jutro, pozostałe za kilka dni.</p><div class="btns"><a class="btn gold wide" href="#trening">Wróć do treningu</a></div>`; e.hidden = false; }

  function stop() { if (P) { P.play = false; P.run++; } P = null; Q = null; hush(); }
  const acts = { "k-start"() { $("#k-start")?.remove(); Snd.wake(); Lektor.unlock(); run(); },
    "k-coach"() { if (!P) return; pause(); const f = P.T[P.i]; Coach.open({ fen: P.asking ? P.T[P.asking.i - 1].fen : f.fen, title: `${P.c.name}, ${P.L.t}`, ctx: `Lekcja: ${P.c.name}, ${P.L.t}. Komentarz z kursu: ${f.text || ""}`, run: () => Trener.ask(P.asking ? P.T[P.asking.i - 1].fen : f.fen, P.asking ? "Daj mi wskazówkę do tej pozycji, nie zdradzając najlepszego ruchu." : "Wyjaśnij tę pozycję: o co w niej chodzi i jaki jest plan dla obu stron?", `Lekcja: ${P.c.name}, ${P.L.t}. Komentarz z kursu: ${f.text || ""}`) }); },
    "k-play"() { if (!P) return; $("#k-start")?.remove(); if (P.asking) { const a = P.asking; a.tries = 2; return solved(a, false); } if (P.play) return pause(); if (P.i >= P.T.length - 1) seek(0); else { $("#k-end").hidden = true; Snd.wake(); run(); } },
    "k-next"() { if (!P) return; if (P.asking) return hint(); $("#k-start")?.remove(); const nx = P.T[P.i + 1]; if (!nx) return; if (nx.ask && !P.solved.has(P.i + 1)) { pause(); return askAt(P.i + 1); } seek(P.i + 1, true); if (P.i >= P.T.length - 1 && !P.play) finish(); },
    "k-prev"() { if (P) seek(P.i - 1); }, "k-first"() { if (P) seek(0); }, "k-again"() { if (P) { P.solved.clear(); $("#k-end").hidden = true; seek(0); run(); } },
    "k-voice"(t) { const on = !store.get("lektor", true); store.set("lektor", on); t.setAttribute("aria-pressed", on); if (!on) hush(); else if (Lektor.mode() === "system") toast("Czyta głos telefonu. Lektora ElevenLabs włączysz w Treningu: Lektor i trener."); if (P?.play) { pause(); run(); } },
    "k-speed"(t) { const s = SPEEDS[(SPEEDS.indexOf(speed()) + 1) % SPEEDS.length]; store.set("tempo-lekcji", s); t.textContent = String(s).replace(".", ",") + "×"; if (P?.play) { pause(); run(); } },
    "q-hint": () => qHint(), "q-show": () => qShow(), "q-next"() { if (!Q) return; Q.k++; qLine(); } };
  document.addEventListener("click", e => { const t = e.target.closest("button"); if (t?.id && t.id in acts) { e.stopPropagation(); acts[t.id](t); } }, true);
  // Oś czasu: stuknięcie albo przeciągnięcie przewija lekcję
  const tlSeek = e => { const tl = e.target.closest?.("#k-tl"); if (!tl || !P || (e.type === "pointermove" && !e.buttons)) return; const r = tl.getBoundingClientRect(), i = Math.round((e.clientX - r.left) / r.width * (P.T.length - 1)); if (i !== P.i) { $("#k-start")?.remove(); seek(i); } };
  document.addEventListener("pointerdown", tlSeek); document.addEventListener("pointermove", tlSeek);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState !== "visible" && P?.play) pause(); });
  return { shelf, keysLine, course, lessonView, drillView, startLesson, startDrill, stop, busy: () => !!(P?.play || P?.asking || Q?.it), kursOf, ours, track }; })();
