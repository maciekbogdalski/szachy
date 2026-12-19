// Repertuary i Biblioteka debiutów: pełne drzewa wariantów. Uczysz się, grając KAŻDY swój ruch od 1. ruchu; przeciwnik
// odpowiada według teorii (w repertuarach: według partii klubowych). Każdy Twój ruch ma własne powtórki. Komentarze są
// z kursu, z reguł (opis.js) albo ze Stockfisha; model językowy tylko na żądanie („Zapytaj trenera”).
// Drzewa biblioteki (debiuty/bib) mają ruchy obu stron; strona, którą grasz, wybiera się na stronie debiutu.
const Rep = (() => {
  const raw = {}, trees = {}, GAP = [0, 1, 3, 7, 16, 35, 80, 180], today = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 6e4) / 864e5);
  const GRUPY = { pulapki: "Pułapki", otwarte: "1.e4 e5", sycylijska: "Obrona sycylijska", e4: "Inne obrony na 1.e4", d4: "1.d4 d5 i systemy", indyjskie: "Obrony indyjskie i holenderska", skrzydlowe: "Debiuty skrzydłowe" };
  let list = null, blist = null, R = null, SRS = null;
  const epd = f => f.split(" ").slice(0, 4).join(" "), srs = () => (SRS ??= store.get("rep-srs", {})), keyOf = (t, n) => epd(t.n[n.p].f) + "|" + n.s;
  const card = (t, n) => srs()[keyOf(t, n)], learned = (t, n) => (card(t, n)?.l || 0) >= 1, due = (t, n) => { const c = card(t, n); return !!c && c.l >= 1 && c.d <= today(); };
  function grade(t, n, ok, fresh) { const s = srs(), k = keyOf(t, n), c = s[k] || { l: 0, d: 0, n: 0 }; if (fresh) { c.l = Math.max(c.l, 1); c.d = today() + 1; } else if (ok) { if (c.d <= today()) { c.l = Math.min(GAP.length - 1, c.l + 1); c.d = today() + GAP[c.l]; } } else { c.l = 1; c.d = today() + 1; c.n++; } s[k] = c; store.set("rep-srs", s); }
  async function index() { if (list) return list; try { list = await (await fetch("debiuty/index.json", { cache: "no-cache" })).json(); } catch { list = []; } return list; }
  async function bindex() { if (blist) return blist; try { blist = await (await fetch("debiuty/bib/index.json", { cache: "no-cache" })).json(); } catch { blist = []; } return blist; }
  const isBib = async id => (await bindex()).some(r => r.id === id);
  const sideOf = (id, def) => store.get("bib-side", {})[id] || def;
  // Pogłębione drzewa (debiuty/glebokie): osobno dla każdej strony, z odpowiedziami przeciwnika z bazy Lichess. Gdy ich brak, drzewo teorii z biblioteki.
  let deep = null; const deepIdx = async () => { if (deep) return deep; try { deep = await (await fetch("debiuty/glebokie/index.json", { cache: "no-cache" })).json(); } catch { deep = {}; } return deep; };
  async function tree(id) { const bib = await isBib(id), url = bib ? `debiuty/bib/${id}.json` : `debiuty/${id}.json`;
    if (!raw[id]) raw[id] = await (await fetch(url, { cache: "no-cache" })).json(); const side = bib ? sideOf(id, raw[id].side) : raw[id].side, k = id + "|" + side;
    if (!trees[k] && bib && (await deepIdx())[id + "-" + side]) { try { const d = await (await fetch(`debiuty/glebokie/${id}-${side}.json`, { cache: "no-cache" })).json(); trees[k] = prep({ ...raw[id], ...d, n: d.n, side, bib: true, gl: true }); } catch {} }
    if (!trees[k]) trees[k] = prep(bib ? resided(raw[id], side) : { ...raw[id], n: raw[id].n.map(n => ({ ...n })) }); return trees[k]; }
  // Drzewo biblioteki z punktu widzenia wybranej strony: ruchy teorii stają się „Twoimi” (o) albo przeciwnika (r),
  // błędy przeciwnika (b) masz ukarać, a własne błędy (x) to pułapki do omijania.
  function resided(T, side) { const n = T.n.map(x => ({ ...x })), turn = i => n[i].f.split(" ")[1];
    for (const x of n) { if (x.p < 0) continue; const mine = turn(x.p) === side;
      if (x.t === "t" || x.t === "e") { x.src = x.t === "t" ? "teoria" : "silnik"; x.t = mine ? "o" : "r"; x.w ??= 1; }
      else if (x.t === "b") x.t = mine ? "x" : "b";
      else if (x.t === "k") x.t = ["x", "kx"].includes(n[x.p].t) ? "kx" : mine ? "ko" : "kr"; }
    return { ...T, side, bib: true, n }; }
  const weight = n => n.q ?? n.w ?? (n.src === "kurs" ? 30 : 4);
  function prep(t) { t.kids = t.n.map(() => []); t.n.forEach((n, i) => { n.i = i; if (n.p >= 0) t.kids[n.p].push(i); }); for (const k of t.kids) k.sort((a, b) => weight(t.n[b]) - weight(t.n[a]));
    t.main = i => t.kids[i].filter(k => "or".includes(t.n[k].t)); t.lines = []; const walk = (i, path) => { const ks = t.main(i); if (!ks.length && i) t.lines.push(path); for (const k of ks) walk(k, [...path, k]); }; walk(0, []);
    t.reach = path => path.reduce((a, i) => a * (t.n[i].t === "r" && t.n[i].q != null ? t.n[i].q / 100 : 1), 1); t.lines.forEach(l => (l.reach = t.reach(l))); return t; }
  const label = (t, n) => { const f = t.n[n.p].f.split(" "); return `${f[5]}${f[1] === "w" ? "." : "…"}${n.s}`; };
  const nameOf = (t, path) => { for (let k = path.length - 1; k >= 0; k--) if (t.n[path[k]].n) return OPIS.nazwa(t.n[path[k]].n); return t.tytul; };
  const planOf = (t, i) => { while (i > 0) { if (t.n[i].plan) return t.n[i].plan; i = t.n[i].p; } return ""; };
  const ours = (t, path) => path.map(i => t.n[i]).filter(n => n.t === "o");
  const pathTo = (t, i) => { const a = []; while (i > 0) { a.unshift(i); i = t.n[i].p; } return a; };
  const stats = t => { const o = t.n.filter(n => n.t === "o"), s = { all: o.length, known: o.filter(n => learned(t, n)).length, due: o.filter(n => due(t, n)).length, bledy: t.n.filter(n => n.t === "b").length, pulapki: t.n.filter(n => n.t === "x").length };
    if (t.bib) { const m = store.get("bib-sum", {}), k = t.id + "|" + t.side; if (s.known || m[k]) { m[k] = { k: s.known, a: s.all, d: s.due }; store.set("bib-sum", m); } } return s; };
  const shortName = s => (s || "").replace(/^[^:]+: /, "");
  const side2 = s => (s === "w" ? "białymi" : "czarnymi"), cut = a => (a || "").replace(/\s*Kara zaczyna się od [^.]+\.?/, "").trim();
  const fold = s => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l");

  // ---------- Półka w Treningu: repertuary ----------
  const shelfBox = () => { setTimeout(fill, 0); return `<section class="reps" id="rep-shelf" aria-busy="true"><h2>Wasze repertuary</h2><p class="soft sm">Drzewa wariantów z Waszych partii, z oceną Stockfisha. Grasz każdy swój ruch.</p><div class="rgrid" id="rep-grid"></div></section>`; };
  async function fill() { const box = $("#rep-grid"); if (!box) return; const L = await index(); if (!L.length) { box.innerHTML = `<p class="soft sm">Drzewa jeszcze się budują.</p>`; return; }
    const ts = await Promise.all(L.map(r => tree(r.id).catch(() => null))); if (!$("#rep-grid")) return; let dueAll = 0;
    box.innerHTML = L.map((r, k) => { const t = ts[k]; if (!t) return ""; const s = stats(t); dueAll += s.due; return `<a class="rcard" href="#rep-${r.id}" style="--tone:${r.kolor}"><b>${esc(r.tytul)}</b><span class="sm">${esc(r.pod)}${r.dla ? ` · ${esc(r.dla)}` : ""}</span><span class="sm soft">${s.known} z ${s.all} ruchów${s.due ? ` · do powtórki ${s.due}` : ""}</span><i class="c-bar"><i style="width:${(100 * s.known) / Math.max(1, s.all)}%"></i></i></a>`; }).join("");
    for (const v of Object.values(store.get("bib-sum", {}))) dueAll += v.d || 0;
    $("#rep-shelf").removeAttribute("aria-busy"); if (dueAll) box.insertAdjacentHTML("beforebegin", `<div class="ask due"><span><b>Powtórka debiutów: ${pl(dueAll, "ruch", "ruchy", "ruchów")}</b><span class="sm">Każdy ruch wraca, zanim go zapomnisz.</span></span><a class="btn dark" href="#repx-all-powt">Powtórz</a></div>`); }

  // ---------- Półka w Treningu: biblioteka wszystkich debiutów ----------
  const libBox = () => { setTimeout(fillLib, 0); return `<section class="lib" id="lib-shelf" aria-busy="true"><h2>Biblioteka debiutów</h2><p class="soft sm">Wszystkie debiuty z bazy nazwanych wariantów: teoria obu stron, gambity, typowe błędy i pułapki, każdy ruch oceniony przez Stockfisha. Każdy debiut ćwiczysz białymi albo czarnymi.</p>
    <input type="search" id="lib-q" placeholder="Szukaj: Najdorf, Stafford, londyński…" aria-label="Szukaj debiutu" autocomplete="off"><div id="lib-list"></div></section>`; };
  async function fillLib() { const box = $("#lib-list"); if (!box) return; const L = await bindex(); if (!L.length) { box.innerHTML = `<p class="soft sm">Biblioteka jeszcze się buduje.</p>`; return; } const sum = store.get("bib-sum", {});
    const row = r => { const sd = sideOf(r.id, r.side), s = sum[r.id + "|" + sd], pc = s ? Math.round((100 * s.k) / Math.max(1, s.a)) : 0;
      return `<a class="lrow" href="#rep-${r.id}" data-q="${esc(fold(r.tytul + " " + (r.eco || "") + " " + (GRUPY[r.grupa] || "")) + " " + (r.szukaj || ""))}"><span><b>${esc(r.tytul)}</b><span class="sm soft">${r.typ === "pulapki" ? `${r.warianty} pułapek sprawdzonych silnikiem` : `${r.eco ? r.eco + " · " : ""}${pl(r.warianty, "wariant", "warianty", "wariantów")}${r.bledy ? ` · ${pl(r.bledy, "pułapka", "pułapki", "pułapek")}` : ""}`}</span></span>${s ? `<span class="lpc" title="Grasz ${side2(sd)}"><i style="width:${pc}%"></i></span>${s.d ? `<span class="rdue">${s.d}</span>` : ""}` : ""}</a>`; };
    const groups = [...new Set(L.map(r => r.grupa))];
    box.innerHTML = groups.map(g => { const rs = L.filter(r => r.grupa === g); return g === "pulapki" ? `<div class="lfeat">${rs.map(row).join("")}</div>` : `<details class="lgrp"><summary><b>${esc(GRUPY[g] || g)}</b><span class="sm soft">${pl(rs.length, "debiut", "debiuty", "debiutów")}</span></summary>${rs.map(row).join("")}</details>`; }).join("");
    $("#lib-shelf").removeAttribute("aria-busy");
    $("#lib-q").oninput = e => { const q = fold(e.target.value.trim()); for (const a of $$("#lib-list .lrow")) a.hidden = !!q && !q.split(/\s+/).every(w => a.dataset.q.includes(w)); for (const d of $$("#lib-list .lgrp")) { const any = [...d.querySelectorAll(".lrow")].some(a => !a.hidden); d.hidden = !any; if (q) d.open = any; } }; }

  // ---------- Strona debiutu z mapą wariantów ----------
  function home(id) { setTimeout(() => drawHome(id), 0); return `<div class="rep" id="rep-home"><div class="bar two"><a href="#debiuty" aria-label="Wróć">${icon(I.back)}</a><div><b id="rh-t">Debiut</b><span class="sm soft" id="rh-s"></span></div><span></span></div><div id="rh-body" aria-busy="true"><p class="soft">Wczytuję drzewo wariantów…</p></div></div>`; }
  async function drawHome(id) { SRS = null; const t = await tree(id).catch(() => null), b = $("#rh-body"); if (!b) return; if (!t) { b.innerHTML = `<p class="soft">Nie udało się wczytać drzewa.</p>`; return; }
    const s = stats(t), trapsCourse = t.typ === "pulapki", fresh = t.lines.filter(l => ours(t, l).some(n => !learned(t, n))), next = fresh[0], plans = t.lines.filter(l => planOf(t, l.at(-1))).length;
    $("#rh-t").textContent = t.tytul; $("#rh-s").textContent = t.bib ? (t.typ === "pulapki" ? "sprawdzone Stockfishem" : `${GRUPY[t.grupa] || ""}`) : `${t.pod}${t.dla ? " · " + t.dla : ""}`; document.querySelector("#rep-home").style.setProperty("--tone", t.kolor || "var(--felt)");
    const root = (() => { let i = 0; const a = []; while (t.main(i).length === 1) { i = t.main(i)[0]; a.push(i); } return { i, txt: a.map(k => label(t, t.n[k])).join(" ") }; })();
    const sideSeg = t.bib ? `<div class="seg rside" role="group" aria-label="Którą stroną grasz"><button data-s="w" aria-pressed="${t.side === "w"}">Grasz białymi</button><button data-s="b" aria-pressed="${t.side === "b"}">Grasz czarnymi</button></div>${t.idee?.[t.side] ? `<p class="ridee">${t.typ === "pulapki" ? "" : `<b>Plan ${t.side === "w" ? "białych" : "czarnych"}:</b> `}${esc(t.idee[t.side])}</p>` : ""}` : "";
    const traps = t.n.filter(n => n.t === "b"), avoid = t.n.filter(n => n.t === "x");
    const acts = trapsCourse
      ? `<a class="btn gold wide" href="#repx-${id}-kara">Ćwicz pułapki ${side2(t.side)} (${traps.length})</a><div class="racts">${avoid.length ? `<a class="btn line" href="#repx-${id}-ucz">Unikaj pułapek (${avoid.length})</a>` : ""}<a class="btn line" href="#repx-${id}-powt">Powtórka${s.due ? ` (${s.due})` : ""}</a></div>`
      : `<a class="btn gold wide" href="#repx-${id}-ucz">${next ? `Ucz się: ${esc(shortName(nameOf(t, next)))}` : "Wszystko poznane: ucz się od nowa"}</a>
        <div class="racts"><a class="btn line" href="#repx-${id}-powt">Powtórka${s.due ? ` (${s.due})` : ""}</a><a class="btn line" href="#repx-${id}-spar">Sparing</a>${s.bledy ? `<a class="btn line" href="#repx-${id}-kara">Kara za błędy (${s.bledy})</a>` : ""}${plans ? `<a class="btn line" href="#repx-${id}-plany">Plany</a>` : ""}${t.bib ? `<a class="btn line" href="#zad-d-${id}">Zadania z partii</a>` : ""}</div>`;
    const trapList = trapsCourse ? `<h2>Twoje pułapki</h2><ul class="rtraps">${traps.map(n => `<li><a href="#repx-${id}-kara-${n.i}"><b>${esc(n.tytul || label(t, n))}</b><span class="sm soft">${esc(n.c || "")}</span></a></li>`).join("") || `<li class="soft sm">Tą stroną nie ma pułapek do zastawienia.</li>`}</ul>
      <h2>Nie daj się złapać</h2><ul class="rtraps">${avoid.map(n => { const ok = t.kids[n.p].map(k => t.n[k]).find(k => k.t === "o"); return `<li><a href="${ok ? `#repx-${id}-ucz-${ok.i}` : `#rep-${id}`}"><b>${esc(n.tytul || label(t, n))}</b><span class="sm soft">Nie graj ${esc(label(t, n))}. ${ok ? `Bezpiecznie: ${esc(label(t, ok))}.` : ""}</span></a></li>`; }).join("") || `<li class="soft sm">Tą stroną nie grozi żadna pułapka z kursu.</li>`}</ul>` : "";
    b.innerHTML = `<p class="rintro">${esc(t.intro || "")}</p>${sideSeg}
      <div class="rstat"><span><b>${s.known}</b> z ${s.all} ruchów</span>${trapsCourse ? "" : `<span><b>${t.lines.length}</b> linii</span>`}<span><b>${s.bledy}</b> ${trapsCourse ? "do zastawienia" : "błędów przeciwnika"}</span>${s.pulapki ? `<span><b>${s.pulapki}</b> do omijania</span>` : ""}</div>
      ${t.gl && t.dane === "lichess" ? `<p class="sm soft">Odpowiedzi przeciwnika z partii graczy 1400–2000 na Lichess, z procentem, jak często się je gra. Częste złe ruchy to typowe błędy z karą.</p>` : t.bib && !t.gl && t.typ !== "pulapki" ? `<p class="sm soft">Drzewo z teorii i Stockfisha. Pogłębiona wersja z odpowiedziami z partii klubowych jeszcze się buduje.</p>` : !t.bib && t.dane === "teoria" ? `<p class="sm soft">Teraz drzewo jest z teorii i Stockfisha. Częstości z partii klubowych dojdą po dodaniu tokenu Lichess.</p>` : ""}
      <div class="btns col">${acts}</div>${trapList}
      ${trapsCourse ? "" : `<h2>Mapa wariantów</h2><p class="sm soft">${esc(root.txt)}</p><ul class="rmap">${t.bib ? rows(t, root.i, id, true) : branch(t, root.i, 0, id)}</ul>`}
      ${!trapsCourse && avoid.length ? `<h2>Uważaj</h2><ul class="rwarn">${avoid.slice(0, 15).map(n => `<li><b>${esc(label(t, n))}?</b> <span class="sm">${esc(cut(n.c || n.a))} ${esc(n.kara || "")}</span></li>`).join("")}</ul>` : ""}`;
    b.removeAttribute("aria-busy");
    for (const x of $$(".rside button")) x.onclick = () => { const m = store.get("bib-side", {}); m[id] = x.dataset.s; store.set("bib-side", m); drawHome(id); };
    $(".rmap")?.addEventListener("toggle", e => { const d = e.target; if (d.tagName === "DETAILS" && d.open && d.dataset.j && !d.dataset.done) { d.dataset.done = 1; d.querySelector("ul").innerHTML = rows(t, +d.dataset.j, id, false); } }, true); }
  // Postęp w poddrzewie: ile Twoich ruchów, ile znasz, ile do powtórki.
  function sub(t, k) { const o = []; const all = x => { if (t.n[x].t === "o") o.push(t.n[x]); for (const y of t.main(x)) all(y); }; all(k); return { a: o.length, k: o.filter(n => learned(t, n)).length, d: o.filter(n => due(t, n)).length }; }
  // Mapa biblioteki: w każdym rozgałęzieniu (obu stron) wiersz z ruchem, nazwą wariantu i postępem; głębsze poziomy dopiero po rozwinięciu.
  function rows(t, i, id, top) { return t.main(i).map(k => { let j = k, nm = t.n[k].n; while (t.main(j).length === 1) { j = t.main(j)[0]; nm = t.n[j].n || nm; } const n = t.n[k], p = sub(t, k), deeper = t.main(j).length > 1;
      const tag = n.t === "o" ? `<span class="rq soft">Ty</span>` : n.d >= 150 ? `<span class="rq bad">?!</span>` : n.q != null ? `<span class="rq">${Math.round(n.q)}%</span>` : `<span class="rq soft"></span>`;
      const inner = `<span class="rmv">${esc(label(t, n))}</span><span class="rnm">${esc(shortName(OPIS.nazwa(nm)) || "")}</span>${tag}<span class="rpg" title="${p.k} z ${p.a} ruchów"><i style="width:${(100 * p.k) / Math.max(1, p.a)}%"></i></span>${p.d ? `<span class="rdue">${p.d}</span>` : "<span></span>"}`;
      return deeper ? `<li><details data-j="${j}"><summary><span class="rrow">${inner}</span></summary><a class="rgo" href="#repx-${id}-ucz-${k}">Ucz się tego wariantu</a><ul></ul></details></li>` : `<li><a class="rrow" href="#repx-${id}-ucz-${k}">${inner}</a></li>`; }).join(""); }
  // Mapa repertuaru: od każdego wyboru przeciwnika pokazuje jego odpowiedzi z częstością, nazwą i postępem.
  function branch(t, i, depth, id) { const rs = t.main(i).filter(k => t.n[k].t === "r"); let html = "";
    for (const k of rs) { let j = k, nm = t.n[k].n; while (t.main(j).length === 1) { j = t.main(j)[0]; nm = t.n[j].n || nm; }
      const p = sub(t, k), n = t.n[k];
      const row = `<a class="rrow" href="#repx-${id}-ucz-${k}"><span class="rmv">${esc(label(t, n))}</span><span class="rnm">${esc(shortName(OPIS.nazwa(nm)) || "")}</span>${n.q != null ? `<span class="rq">${Math.round(n.q)}%</span>` : n.src === "silnik" ? `<span class="rq soft">silnik</span>` : ""}<span class="rpg" title="${p.k} z ${p.a} ruchów"><i style="width:${(100 * p.k) / Math.max(1, p.a)}%"></i></span>${p.d ? `<span class="rdue">${p.d}</span>` : ""}</a>`;
      const deeper = t.main(j).some(x => t.n[x].t === "r") ? branch(t, j, depth + 1, id) : "";
      html += deeper ? `<li><details${depth < 1 ? " open" : ""}><summary>${row}</summary><ul>${deeper}</ul></details></li>` : `<li>${row}</li>`; }
    return html; }

  // ---------- Ekran treningu ----------
  const MODES = { ucz: "Nauka linii", powt: "Powtórka", spar: "Sparing", kara: "Kara za błędy", plany: "Plany i struktury" };
  const parse = arg => { const m = arg.match(/^(.+?)-(ucz|powt|spar|kara|plany)(?:-(\d+))?$/) || []; return [m[1] || "all", m[2] || "powt", m[3]]; };
  function trainView(arg) { const [id, mode] = parse(arg); return `<div class="fit drill rtrain"><div class="bar two"><a href="${id === "all" ? "#debiuty" : "#rep-" + id}" aria-label="Wróć">${icon(I.back)}</a><div><b id="r-title">${esc(MODES[mode] || "Trening")}</b><span class="sm soft" id="r-sub"></span></div><span><b id="r-count" class="qc"></b></span></div>
      <div class="lstage"><div id="rboard"></div></div><div class="qdots" id="r-dots"></div>
      <div class="cap" id="r-cap" aria-live="polite"><span id="r-chip" class="chip none"></span><p id="r-text"></p></div><div class="ropts" id="r-opts" hidden></div><div class="kend" id="r-end" hidden></div></div>
      <div class="deck" id="r-deck"><button id="r-hint" class="wide"><span>Podpowiedź</span></button><button id="r-show" class="wide"><span>Pokaż ruch</span></button></div>`; }
  const say = (chip, text, cls = "", prev = "") => { const c = $("#r-chip"), p = $("#r-text"); if (!p) return; c.textContent = chip; c.className = "chip" + (chip ? "" : " none") + (cls ? " " + cls : ""); p.innerHTML = (prev ? `<span class="rprev">${esc(prev)}</span>` : "") + esc(text); };
  // Powtórka „wszystko”: repertuary i te debiuty z biblioteki, które już ćwiczysz (strona jak ostatnio).
  async function allIds() { const sum = store.get("bib-sum", {}), b = (await bindex()).map(r => r.id).filter(id => Object.keys(sum).some(k => k.startsWith(id + "|") && sum[k].k)); return [...(await index()).map(r => r.id), ...b]; }
  async function start(arg) { const [id, mode, x] = parse(arg); stop(); SRS = null; const ids = id === "all" ? await allIds() : [id], ts = (await Promise.all(ids.map(i => tree(i).catch(() => null)))).filter(Boolean); if (!$("#rboard") || !ts.length) return;
    R = { mode, ts, chess: new Chess(), wait: true, k: 0, ok: 0, err: 0, items: [] }; R.b = playable($("#rboard"), { chess: R.chess, flip: () => !!R?.flip, can: () => !!R && !R.wait && !!R.cur, on: m => move(m), label: "Szachownica debiutu", arrow: () => R?.arrow || [] });
    const t0 = ts[0], from = x != null && x !== "" ? +x : null;
    if (mode === "ucz") { let lines = from != null ? t0.lines.filter(l => l.includes(from)) : t0.lines; if (t0.typ === "pulapki" && from == null) lines = lines.filter(l => l.some(i => t0.n[i].t === "o" && t0.kids[t0.n[i].p].some(k => t0.n[k].t === "x"))); const fresh = lines.filter(l => ours(t0, l).some(n => !learned(t0, n))); R.items = (fresh.length ? fresh : lines).slice(0, 3).map(l => ({ t: t0, path: l })); }
    else if (mode === "powt") { for (const t of ts) for (const l of t.lines) { const d = ours(t, l).filter(n => due(t, n)).length; if (d) R.items.push({ t, path: l, d }); } R.items.sort((a, b) => b.d - a.d); const seen = new Set(); R.items = R.items.filter(it => { const k = ours(it.t, it.path).filter(n => due(it.t, n)).map(n => keyOf(it.t, n)).join(); if (seen.has(k)) return false; seen.add(k); return true; }).slice(0, 10); }
    else if (mode === "spar") R.items = Array.from({ length: 5 }, () => ({ t: t0, spar: true }));
    else if (mode === "kara") { const bs = t0.n.filter(n => n.t === "b" && (from == null || n.i === from)), rank = n => { const k = kidOf({ t: t0, kara: n }); return !k ? 3 : !card(t0, k) ? 0 : due(t0, k) ? 1 : 2; };
      R.items = shuffle(bs).sort((a, b) => rank(a) - rank(b) || (b.q ?? 0) - (a.q ?? 0)).slice(0, t0.typ === "pulapki" ? 6 : 8).map(n => ({ t: t0, kara: n })); }
    else if (mode === "plany") { const pool = ts.flatMap(t => t.lines.map(l => ({ t, path: l, plan: planOf(t, l.at(-1)) })).filter(x => x.plan)), uniq = [...new Map(pool.map(x => [x.plan, x])).values()]; R.items = shuffle(uniq).slice(0, 6).map(x => ({ ...x, quiz: true })); const other = ts.length === 1 ? (await Promise.all((await index()).map(r => tree(r.id).catch(() => null)))).filter(Boolean) : ts; R.pool = [...new Map(other.flatMap(t => t.lines.map(l => planOf(t, l.at(-1))).filter(Boolean)).map(p => [p, p])).values()]; }
    $("#r-hint").onclick = () => hint(false); $("#r-show").onclick = () => hint(true);
    if (!R.items.length) return empty(id, mode); item(); }
  const kidOf = it => it.t.n[it.t.kids[it.kara.i].find(k => it.t.n[k].t === "ko")];
  const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function empty(id, mode) { $("#r-deck").hidden = true; $("#r-cap").hidden = true; const e = $("#r-end"); e.innerHTML = `<h2>${mode === "powt" ? "Na dziś wszystko" : "Nic tu jeszcze nie ma"}</h2><p class="soft">${mode === "powt" ? "Nie masz ruchów do powtórki. Wróć jutro albo naucz się nowej linii." : "Tą stroną to drzewo nie ma takich ćwiczeń. Spróbuj drugim kolorem."}</p><div class="btns"><a class="btn gold wide" href="${id === "all" ? "#debiuty" : `#rep-${id}`}">Wróć</a></div>`; e.hidden = false; }

  // Jedno ćwiczenie: linia, sparing, kara albo pytanie o plan.
  async function item() { const it = R.items[R.k]; if (!it) return done(); R.it = it; R.t = it.t; R.j = 0; R.cur = null; R.arrow = []; R.wrong = 0; R.newCount = 0; $("#r-end").hidden = true; $("#r-deck").hidden = false; $("#r-cap").hidden = false; $("#r-opts").hidden = true;
    $("#r-dots").innerHTML = R.items.map((_, k) => `<i class="${k < R.k ? "ok" : k === R.k ? "on" : ""}"></i>`).join(""); $("#r-count").textContent = `${R.k + 1}/${R.items.length}`; R.flip = R.t.side === "b";
    // Kara: dochodzisz do pułapki własnymi ruchami (w kursie pułapek od 1. ruchu, w innych od kilku ruchów wcześniej).
    if (it.kara) { const b = it.kara, lead = pathTo(R.t, b.p); R.path = [...lead, b.i]; let k = b.i; for (;;) { const nx = R.t.kids[k].find(x => ["ko", "kr"].includes(R.t.n[x].t)); if (nx == null) break; R.path.push(nx); k = nx; }
      R.j = R.t.typ === "pulapki" ? 0 : Math.max(0, lead.length - 4); R.chess.load(R.j ? R.t.n[R.path[R.j - 1]].f : new Chess().fen()); R.b.paint(null, { now: true }); R.b.arrows([]);
      $("#r-sub").textContent = b.tytul || shortName(nameOf(R.t, lead)); say("", R.t.typ === "pulapki" ? `Grasz ${side2(R.t.side)}. Zagraj ruchy prowadzące do pułapki i czekaj na błąd przeciwnika.` : "Zagraj kilka ruchów linii i czekaj na błąd przeciwnika."); R.wait = true; const me = R; await nap(600); if (R !== me) return; return step(); }
    if (it.quiz) return quiz(it);
    R.path = it.spar ? [] : it.path; R.chess.reset(); R.b.paint(null, { now: true }); R.b.arrows([]); $("#r-sub").textContent = it.spar ? R.t.tytul : shortName(nameOf(R.t, it.path));
    say("", R.mode === "ucz" ? `Grasz ${side2(R.t.side)}. Zagrasz każdy swój ruch od początku.` : `Grasz ${side2(R.t.side)}.`); R.wait = true; const me = R; await nap(500); if (R === me) step(); }
  // Następny półruch w linii (w sparingu przeciwnik losuje odpowiedź według częstości w partiach albo w teorii).
  async function step() { if (!R || !$("#rboard")) return; const t = R.t, me = R; let i = R.path[R.j];
    if (R.it.spar && i == null) { const at = R.j ? R.path[R.j - 1] : 0, ks = t.kids[at].filter(k => !["x", "kx"].includes(t.n[k].t)); if (ks.length) { if (["o", "ko"].includes(t.n[ks[0]].t)) i = ks[0]; else { const w = ks.map(k => weight(t.n[k])), s = w.reduce((a, b) => a + b, 0); let r = Math.random() * s; i = ks.find((k, n) => (r -= w[n]) <= 0) ?? ks[0]; } R.path.push(i); } }
    if (i == null) return finish(); const n = t.n[i];
    if (!["o", "ko"].includes(n.t)) { R.wait = true; R.cur = null; R.arrow = []; await nap(R.mode === "ucz" ? 520 : 330); if (R !== me) return; play(n); R.prev = "";
      if (n.t === "b") say(n.q == null && t.bib ? "Błąd przeciwnika" : "Typowy błąd", `${label(t, n)}${n.q != null ? `: tak gra ${Math.round(n.q)}% graczy klubowych` : ""}. ${cut(n.a).replace(/^[^.]*błąd[^.]*\.\s*/, "")} Ukarz go.`, "bad");
      else if (n.t === "kr") say("Przeciwnik", `${label(t, n)}`);
      else { const txt = R.mode === "ucz" ? `${label(t, n)}${n.n ? " · " + shortName(OPIS.nazwa(n.n)) : ""}. ${n.c || n.a || ""}` : `${label(t, n)}${n.q != null ? ` · ${Math.round(n.q)}% partii` : ""}`; say("Przeciwnik", txt); R.prev = R.mode === "ucz" ? txt : ""; }
      R.j++; await nap(R.mode === "ucz" ? 200 : 60); if (R !== me) return; return step(); }
    R.cur = n; R.tries = 0; R.wait = false; const fresh = ["ucz", "kara"].includes(R.mode) && !learned(t, n) && n.t === "o";
    if (fresh) { R.newCount++; R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Nowy ruch", `Zagraj ${label(t, n)}. ${n.c || n.a || ""}`, "ask", R.prev); }
    else if (n.t === "ko" && t.n[n.p].t === "b") { R.arrow = []; R.b.paint(null, { now: true }); } // opis błędu przeciwnika zostaje na ekranie
    else { R.arrow = []; R.b.paint(null, { now: true }); say("Twój ruch", n.t === "ko" ? "Dokończ karę." : R.mode === "ucz" ? "Ten ruch już znasz. Zagraj go." : "", "ask", R.mode === "ucz" ? R.prev : ""); } }
  function play(n) { const m = R.chess.move(n.s); if (!m) return; R.b.paint({ from: m.from, to: m.to }, { ms: 260 }); Snd.go(m.captured ? "take" : "tock"); }
  function move(m) { let n = R.cur; const t = R.t; if (!n) return;
    // Inny ruch z teorii: w sparingu zaliczony (gra idzie tą linią), w nauce i powtórce bez kary, ale z prośbą o ruch z tej linii.
    if (m.san !== n.s && n.t === "o") { const alt = t.kids[n.p].map(k => t.n[k]).find(x => x.t === "o" && x.s === m.san);
      if (alt && R.it.spar) { R.path[R.j] = alt.i; R.cur = n = alt; }
      else if (alt) { R.b.paint(null, { now: true }); say("Też teoria", `${m.san} też jest w teorii${alt.n ? ` (${shortName(OPIS.nazwa(alt.n))})` : ""}. W tej linii ćwiczymy ${label(t, n)}.`, "ask"); R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); return; } }
    if (m.san === n.s) { const fresh = ["ucz", "kara"].includes(R.mode) && !learned(t, n) && n.t === "o"; R.cur = null; R.arrow = []; play(n);
      if (n.t === "o") grade(t, n, R.tries === 0, fresh); else if (n.t === "ko" && t.n[n.p].t === "b") grade(t, n, R.tries === 0, !card(t, n));
      if (R.tries === 0) R.ok++; if (!fresh) say("Dobrze", n.t === "ko" ? n.c || n.a || "" : "", "good");
      R.j++; R.wait = true; const me = R; setTimeout(() => R === me && step(), R.mode === "ucz" ? 280 : 160); return; }
    R.tries++; R.err++; Snd.go("bad"); R.b.paint(null, { now: true }); R.b.box.classList.remove("shake"); void R.b.box.offsetWidth; R.b.box.classList.add("shake");
    const trap = t.kids[n.p].map(k => t.n[k]).find(x => x.t === "x" && x.s === m.san), par = t.n[n.p];
    if (n.t === "o" && R.tries === 1 && learned(t, n)) grade(t, n, false);
    if (trap) { const ref = t.kids[trap.i].map(k => t.n[k]).find(k => k.t === "kx")?.s || trap.refute?.[0]; R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Pułapka!", `${m.san}? ${cut(trap.c || trap.a)}${ref ? ` Przeciwnik odpowie ${ref}.` : ""} ${trap.kara || ""} Graj ${label(t, n)}.`, "bad"); return; }
    if ((["ucz", "kara"].includes(R.mode) && !learned(t, n)) || R.tries >= 2) { R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Nie ten ruch", `${n.t === "ko" ? "Najmocniej jest" : t.bib ? "W tej linii gramy" : "W repertuarze gramy"} ${label(t, n)}. ${n.c || n.a || ""}`, "bad"); why(par.f, m.san, n); }
    else say("Nie ten ruch", "Spróbuj jeszcze raz.", "bad"); }
  // Ocena Stockfisha w telefonie: dlaczego Twój ruch jest gorszy od ruchu z teorii. Bez modelu językowego.
  async function why(fen, san, n) { if (typeof engine === "undefined" || engine.dead) return; const c = new Chess(fen), side = c.turn(); if (!c.move(san)) return; try { const r = await engine.ask(c.fen(), 11, true, 1, 500); if (!R || R.cur !== n) return; const v = r.m != null ? (r.m > 0 === (side === "w") ? 900 : -900) : (side === "w" ? r.cp : -r.cp), e = n.e || R.t.n[n.p].e, ref = e ? (e.m != null ? (e.m > 0 === (side === "w") ? 900 : -900) : side === "w" ? e.cp : -e.cp) : null;
      if (ref == null) return; const d = ref - v, p = $("#r-text"); if (!p) return; p.textContent += d >= 150 ? ` Po ${san} silnik daje ${OPIS.ocena(r)}: tracisz około ${(d / 100).toFixed(1).replace(".", ",")} pionka.` : d >= 50 ? ` ${san} jest słabsze o ${(d / 100).toFixed(1).replace(".", ",")} pionka.` : ` ${san} też jest grywalne, ale nie należy do tej linii.`; } catch {} }
  function hint(show) { const n = R?.cur; if (!n) return; Snd.go("hint"); R.tries = Math.max(R.tries, 2); if (n.t === "o" && learned(R.t, n)) grade(R.t, n, false);
    if (show) { R.arrow = [{ from: n.u.slice(0, 2), to: n.u.slice(2, 4) }]; R.b.paint(null, { now: true }); say("Ruch", `${label(R.t, n)}. ${n.c || n.a || ""}`); } else { R.b.tint([[n.u.slice(0, 2), "#f6c1509e"]]); say("Podpowiedź", `Rusz figurą z pola ${n.u.slice(0, 2)}.`); } }
  function finish() { const t = R.t, it = R.it, last = R.path.at(-1), e = $("#r-end"); R.cur = null; R.wait = true; Snd.go("good"); $("#r-deck").hidden = true; stats(t);
    const plan = it.kara ? "" : planOf(t, last), nm = it.kara ? "" : shortName(nameOf(t, R.path));
    e.innerHTML = it.kara ? `<h2>${esc(it.kara.tytul || "Kara wymierzona")}</h2>${it.kara.c ? `<p>${esc(it.kara.c)}</p>` : ""}<p class="soft">${esc(it.kara.kara || "")}</p>` : `<h2>${R.err ? "Linia zagrana" : "Bez błędu"}</h2><p class="soft">${esc(nm)}${R.newCount ? ` · nowe ruchy: ${R.newCount}` : ""}</p>${plan ? `<p class="rplan"><b>Plan:</b> ${esc(plan)}</p>` : ""}`;
    e.innerHTML += `<div class="btns"><button class="btn gold wide" id="r-next">${R.k + 1 < R.items.length ? "Dalej" : "Zakończ"}</button>${Trener.on() ? `<button class="btn line wide" id="r-ask">Zapytaj trenera o tę pozycję</button>` : ""}</div>`;
    e.hidden = false; if (Trener.on()) Trener.warm(R.chess.fen()); $("#r-next").onclick = () => { R.k++; R.err = 0; item(); }; const a = $("#r-ask"); if (a) a.onclick = () => Coach.open({ fen: R.chess.fen(), title: nm || t.tytul, ctx: `Debiut: ${t.tytul}. Grasz ${side2(t.side)}. ${plan ? "Plan z kursu: " + plan : ""}`, run: () => Trener.ask(R.chess.fen(), "Wyjaśnij plan dla obu stron w tej pozycji i typowe błędy.", `Debiut: ${t.tytul}`) }); }
  // Pytanie o plan: końcowa pozycja linii i trzy opisy planu do wyboru.
  function quiz(it) { R.chess.load(it.t.n[it.path.at(-1)].f); R.b.paint(null, { now: true }); R.b.arrows([]); R.wait = true; $("#r-deck").hidden = true; $("#r-sub").textContent = shortName(nameOf(it.t, it.path)); say("Pytanie", "Jaki plan pasuje do tej pozycji?");
    const same = [...new Set(it.t.lines.map(l => planOf(it.t, l.at(-1))).filter(p => p && p !== it.plan))], others = [...shuffle(same), ...shuffle(R.pool.filter(p => p !== it.plan && !same.includes(p)))].slice(0, 2), opts = shuffle([it.plan, ...others]), box = $("#r-opts"); box.innerHTML = opts.map((p, k) => `<button class="ropt" data-k="${k}">${esc(p)}</button>`).join(""); box.hidden = false;
    box.onclick = e => { const b = e.target.closest(".ropt"); if (!b || box.dataset.done) return; const ok = opts[+b.dataset.k] === it.plan; box.dataset.done = 1; b.classList.add(ok ? "ok" : "no"); [...box.children].forEach((x, k) => opts[k] === it.plan && x.classList.add("ok")); Snd.go(ok ? "good" : "bad"); ok ? R.ok++ : R.err++;
      say(ok ? "Dobrze" : "Nie ten plan", ok ? "Tak się gra w tej strukturze." : "Zaznaczyłem właściwy plan.", ok ? "good" : "bad"); const me = R; setTimeout(() => { if (R !== me) return; delete box.dataset.done; box.hidden = true; R.k++; item(); }, ok ? 1600 : 3200); }; }
  function done() { $("#r-deck").hidden = true; $("#r-cap").hidden = true; $("#r-opts").hidden = true; Snd.go("finale"); const e = $("#r-end"), id = R.ts.length > 1 ? "all" : R.t.id; stats(R.t);
    e.innerHTML = `<h2>Koniec sesji</h2><p class="soft">Bez błędu: ${R.ok}, z poprawką: ${R.err}.</p><div class="btns"><a class="btn gold wide" href="${id === "all" ? "#trening" : `#rep-${id}`}">Wróć ${id === "all" ? "do nauki" : "do debiutu"}</a></div>`; e.hidden = false; }
  function stop() { R = null; }
  // peek: dla testów, co trener teraz oczekuje (ruch albo plan w pytaniu).
  return { shelfBox, fill, libBox, fillLib, home, trainView, start, stop, index, bindex, tree, busy: () => !!R?.cur, peek: () => R && { u: R.cur?.u, s: R.cur?.s, t: R.cur?.t, flip: !!R.flip, plan: R.it?.quiz ? R.it.plan : null, mode: R.mode, wait: R.wait } };
})();
