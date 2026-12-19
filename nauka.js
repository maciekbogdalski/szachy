"use strict";
// NAUKA, działy poza debiutami: taktyka z otwartej bazy zadań Lichess, końcówki z bazą końcówek Lichess i struktury gry środkowej ze Stockfishem.
// Strony: #taktyka, #mot-<motyw>, #zad-<źródło> (rozwiązywanie), #koncowki, #kon-<lekcja>, #srodek, #str-<struktura>, #gra-<lekcja> (gra z oceną ruchów).
const Hub = (() => {
  const get = async url => { const r = await fetch(url, { cache: "no-cache" }); if (!r.ok) throw new Error(url + " " + r.status); return r.json(); };
  let zIdx = null; const zindex = async () => (zIdx ??= await get("zadania/index.json").catch(() => null));
  const sets = {}, zset = async src => (sets[src] ??= await get(`zadania/${src}.json`));
  const back = (to, label) => `<div class="subbar"><a href="${to}" aria-label="Wróć: ${label}">${icon(I.back)}<span>${label}</span></a></div>`;

  // ---------- MOTYWY: nazwy i krótkie wyjaśnienia ----------
  const M = {
    fork: ["Widełki", "Jedna figura atakuje naraz dwie lub więcej. Przeciwnik zdąży uratować tylko jedną."],
    pin: ["Związanie", "Figura nie może się ruszyć, bo odsłoniłaby cenniejszą figurę albo króla, który stoi za nią."],
    skewer: ["Przeszycie", "Odwrotność związania: atakujesz cenną figurę, a gdy ucieknie, bierzesz tę, która stała za nią."],
    discoveredAttack: ["Odsłona", "Ruch jedną figurą otwiera linię drugiej. Z jednego ruchu powstają dwa ataki."],
    doubleCheck: ["Podwójny szach", "Szachują dwie figury naraz. Nie da się zasłonić ani zbić obu, więc król musi uciekać."],
    hangingPiece: ["Wisząca figura", "Figura bez obrony albo obroniona za słabo. Wystarczy ją zauważyć i zbić."],
    trappedPiece: ["Złapana figura", "Figura nie ma bezpiecznego pola ucieczki. Atakujesz ją i wygrywasz materiał."],
    attraction: ["Przyciągnięcie", "Poświęcenie, które ściąga króla albo figurę na pole, gdzie spotka ją cios."],
    deflection: ["Odciągnięcie", "Zmuszasz obrońcę, żeby zszedł z ważnego pola albo linii. Bez niego obrona się sypie."],
    interference: ["Przesłonięcie", "Stawiasz figurę między dwie figury przeciwnika i przerywasz ich współpracę."],
    clearance: ["Oczyszczenie", "Usuwasz własną figurę z pola albo linii, żeby zrobić miejsce innej, silniejszej."],
    xRayAttack: ["Rentgen", "Figura działa przez inną figurę stojącą na tej samej linii."],
    intermezzo: ["Ruch pośredni", "Zamiast oczywistego odbicia najpierw groźniejszy ruch: szach albo atak, i dopiero potem bicie."],
    quietMove: ["Cichy ruch", "Ruch bez szachu i bez bicia, który stawia groźbę nie do odparcia."],
    sacrifice: ["Poświęcenie", "Oddajesz materiał, żeby zyskać więcej: mata, figurę albo wygraną pozycję."],
    capturingDefender: ["Zbicie obrońcy", "Bierzesz figurę, która czegoś broni. Bez niej broniony cel pada."],
    zugzwang: ["Zugzwang", "Każdy ruch przeciwnika pogarsza jego pozycję, a ruszyć się musi."],
    defensiveMove: ["Obrona", "Najlepszy ruch to precyzyjna obrona: odparcie groźby albo uniknięcie straty."],
    equality: ["Ratuj remis", "Stoisz gorzej, a jeden dokładny ruch wystarcza do remisu."],
    exposedKing: ["Odkryty król", "Król bez osłony pionków. Szachy i ataki kończą się matem albo zyskiem materiału."],
    kingsideAttack: ["Atak na króla", "Atak na króla, który zrobił krótką roszadę."],
    queensideAttack: ["Atak po długiej roszadzie", "Atak na króla, który zrobił długą roszadę."],
    attackingF2F7: ["Atak na f2 i f7", "Najsłabsze pole na początku partii, bo broni go tylko król."],
    advancedPawn: ["Daleki pionek", "Pionek blisko pola przemiany rozstrzyga partię."],
    promotion: ["Przemiana", "Pionek dochodzi do ostatniej linii i zmienia się w hetmana."],
    underPromotion: ["Słabsza przemiana", "Przemiana w skoczka, wieżę albo gońca, bo hetman dałby pata albo przegapił mata."],
    enPassant: ["Bicie w przelocie", "Rzadka reguła rozstrzyga zadanie."],
    castling: ["Roszada", "Najlepszym ruchem jest roszada."],
    mateIn1: ["Mat w 1", "Jeden ruch i koniec. Sprawdź każdy szach."],
    mateIn2: ["Mat w 2", "Dwa ruchy do mata. Pierwszy często jest poświęceniem albo cichym ruchem."],
    mateIn3: ["Mat w 3", "Trzy ruchy do mata. Szukaj ruchów, które zostawiają przeciwnikowi jak najmniej odpowiedzi."],
    mateIn4: ["Mat w 4", "Cztery ruchy do mata: długie, wymuszone kombinacje."],
    mateIn5: ["Mat w 5 i więcej", "Bardzo długie kombinacje matowe."],
    backRankMate: ["Mat na ostatniej linii", "Król zamknięty własnymi pionkami. Wieża albo hetman matuje na ostatniej linii."],
    smotheredMate: ["Mat zaduszony", "Skoczek matuje króla otoczonego własnymi figurami."],
    anastasiaMate: ["Mat Anastazji", "Skoczek i wieża albo hetman zamykają króla przy krawędzi planszy."],
    arabianMate: ["Mat arabski", "Skoczek i wieża matują króla w rogu."],
    bodenMate: ["Mat Bodena", "Dwa gońce na krzyżujących się przekątnych matują króla zablokowanego przez własne figury."],
    doubleBishopMate: ["Mat dwoma gońcami", "Dwa gońce na sąsiednich przekątnych matują króla."],
    dovetailMate: ["Mat jaskółczy ogon", "Hetman matuje króla z sąsiedniego pola, a dwa pola ucieczki zajmują jego własne figury."],
    hookMate: ["Mat haczykiem", "Wieża, skoczek i pionek razem matują króla."],
    killBoxMate: ["Mat w pudełku", "Wieża i hetman zamykają króla w kwadracie 3 na 3."],
    vukovicMate: ["Mat Vukovicia", "Wieża matuje na krawędzi, a skoczek odcina królowi ucieczkę."],
    operaMate: ["Mat z opery", "Wieża matuje na ostatniej linii, a goniec jej broni. Nazwa od partii Morphy’ego rozegranej w operze."],
    pillsburysMate: ["Mat Pillsbury’ego", "Wieża matuje, a goniec zamyka królowi drogę."],
    morphysMate: ["Mat Morphy’ego", "Goniec matuje króla w rogu, a wieża odcina mu drogę."],
    balestraMate: ["Mat Balestry", "Goniec matuje z daleka, a hetman zajmuje pola ucieczki."],
    blindSwineMate: ["Mat ślepych świń", "Dwie wieże na przedostatniej linii matują króla."],
    cornerMate: ["Mat w rogu", "Wieża albo hetman i skoczek zamykają króla w rogu."],
    triangleMate: ["Mat trójkątny", "Hetman i wieża ustawione obok króla tworzą trójkąt, z którego nie ma wyjścia."],
    opening: ["Debiut", "Zadania z pierwszych ruchów partii: pułapki i szybkie błędy."],
    middlegame: ["Gra środkowa", "Zadania z gry środkowej, gdy na planszy jest jeszcze dużo figur."],
    endgame: ["Końcówka", "Zadania z końcówek."],
    pawnEndgame: ["Końcówki pionkowe", "Tylko królowie i pionki. Liczy się każde tempo."],
    rookEndgame: ["Końcówki wieżowe", "Wieże i pionki: najczęstsze końcówki w partiach."],
    queenEndgame: ["Końcówki hetmańskie", "Hetmany i pionki."],
    bishopEndgame: ["Końcówki gońcowe", "Gońce i pionki."],
    knightEndgame: ["Końcówki skoczkowe", "Skoczki i pionki."],
    queenRookEndgame: ["Hetman i wieża", "Końcówki z hetmanami i wieżami."],
    oneMove: ["Jeden ruch", "Zadania na jeden ruch: rozgrzewka."],
    short: ["Krótkie", "Dwa ruchy do rozwiązania."],
    long: ["Długie", "Trzy ruchy do rozwiązania."],
    veryLong: ["Bardzo długie", "Cztery ruchy i więcej."],
    master: ["Partie mistrzów", "Pozycje z partii zawodników z tytułem."],
    masterVsMaster: ["Mistrz przeciw mistrzowi", "Pozycje z partii, w których obaj gracze mają tytuł."],
    superGM: ["Elita", "Pozycje z partii najlepszych arcymistrzów świata."],
  };
  const GRUPY = [["Motywy taktyczne", ["fork", "pin", "skewer", "discoveredAttack", "doubleCheck", "hangingPiece", "trappedPiece", "attraction", "deflection", "capturingDefender", "interference", "clearance", "xRayAttack", "intermezzo", "quietMove", "sacrifice", "zugzwang", "attackingF2F7", "advancedPawn", "promotion", "underPromotion", "enPassant", "castling"]],
    ["Maty", ["mateIn1", "mateIn2", "mateIn3", "mateIn4", "mateIn5", "backRankMate", "smotheredMate", "anastasiaMate", "arabianMate", "bodenMate", "doubleBishopMate", "dovetailMate", "hookMate", "killBoxMate", "vukovicMate", "operaMate", "pillsburysMate", "morphysMate", "balestraMate", "blindSwineMate", "cornerMate", "triangleMate"]],
    ["Atak i obrona", ["kingsideAttack", "queensideAttack", "exposedKing", "defensiveMove", "equality"]],
    ["Fazy gry", ["opening", "middlegame", "endgame", "pawnEndgame", "rookEndgame", "queenEndgame", "bishopEndgame", "knightEndgame", "queenRookEndgame"]],
    ["Długość i źródło", ["oneMove", "short", "long", "veryLong", "master", "masterVsMaster", "superGM"]]];
  const mName = k => M[k]?.[0] || k;

  // ---------- Ranking zadań i dziennik ----------
  const elo = () => store.get("tak-elo", 1500), log = () => store.get("tak-log", {});
  function rate(r, win) { const e = elo(), n = store.get("tak-n", 0), k = n < 20 ? 40 : n < 80 ? 24 : 16, p = 1 / (1 + 10 ** ((r - e) / 400)), d = Math.round(k * ((win ? 1 : 0) - p)); store.set("tak-elo", Math.max(400, e + d)); store.set("tak-n", n + 1); return d; }
  const doneIn = list => { const L = log(); return list.filter(p => p[0] in L).length; };

  // ---------- TAKTYKA: półka ----------
  function taktyka() { return back("#trening", "Nauka") + `<section class="top"><h1>Taktyka</h1><p class="soft">Zadania z prawdziwych partii z otwartej bazy Lichess, ułożone według motywów. Twój ranking w zadaniach: <b>${elo()}</b>.</p></section>
    <section class="tight"><a class="btn gold wide" href="#zad-mix">Zadania na Twoim poziomie</a></section><div id="tak-shelf" class="lib" aria-busy="true"><p class="soft">Wczytuję zadania…</p></div>`; }
  async function startTaktyka() { const ix = await zindex(), box = $("#tak-shelf"); if (!box) return; box.removeAttribute("aria-busy"); if (!ix) { box.innerHTML = `<p class="soft">Zadania jeszcze się budują. Zajrzyj za kilka minut.</p>`; return; }
    const L = log(), row = k => { const m = ix.motywy[k]; if (!m) return ""; return `<a class="lrow" href="#mot-${k}"><span><b>${esc(mName(k))}</b><span class="sm soft">${esc(M[k]?.[1] || "")}</span></span><span class="lpc" aria-hidden="true"><i data-k="${k}" style="width:0"></i></span></a>`; };
    box.innerHTML = GRUPY.map(([t, ks], i) => `<details class="lgrp"${i === 0 ? " open" : ""}><summary><b>${t}</b><span class="sm soft">${ks.filter(k => ix.motywy[k]).length} zestawów</span></summary>${ks.map(row).join("")}</details>`).join("") + `<p class="sm soft" style="margin-top:18px">Zadania z debiutów znajdziesz na stronie każdego kursu w dziale Debiuty. Źródło: baza zadań Lichess (CC0), ${ix.dobrych?.toLocaleString("pl-PL")} sprawdzonych zadań, wybrane najpopularniejsze z każdego poziomu.</p>`;
    // Pasek postępu: ile zadań z zestawu już rozwiązane (wczytuje się w tle).
    for (const el of box.querySelectorAll("[data-k]")) zset("m-" + el.dataset.k).then(list => { el.style.width = Math.round(100 * list.filter(p => p[0] in L).length / list.length) + "%"; }).catch(() => {}); }
  function motyw(k) { const m = M[k] || [k, ""]; return back("#taktyka", "Taktyka") + `<section class="top"><h1>${esc(m[0])}</h1><p>${esc(m[1])}</p></section><section class="tight" id="mot-box" aria-busy="true"></section>`; }
  async function startMotyw(k) { const box = $("#mot-box"), ix = await zindex(); if (!box) return; const m = ix?.motywy[k]; box.removeAttribute("aria-busy"); if (!m) { box.innerHTML = `<p class="soft">Brak zadań w tym zestawie.</p>`; return; }
    const list = await zset("m-" + k).catch(() => []), d = doneIn(list), L = log(), first = list.filter(p => L[p[0]] === 1).length;
    box.innerHTML = `<a class="btn gold wide" href="#zad-m-${k}">${d ? "Rozwiązuj dalej" : "Zacznij"}</a><div class="fact"><span>Zadań w zestawie</span><b>${list.length}</b></div><div class="fact"><span>Ranking zadań</span><b>${m.od}–${m.do}</b></div><div class="fact"><span>Rozwiązane</span><b>${d}</b></div><div class="fact"><span>Za pierwszym razem</span><b>${first}</b></div><p class="sm soft" style="margin-top:14px">Zadania dobieramy do Twojego rankingu (${elo()}). Po każdym dobrze rozwiązanym zadaniu ranking rośnie, po błędzie spada.</p>`; }

  // ---------- ROZWIĄZYWANIE ----------
  let Z = null;
  const srcLabel = src => src === "mix" ? "Na Twoim poziomie" : src.startsWith("m-") ? mName(src.slice(2)) : src.startsWith("d-") ? "Zadania z debiutu" : "Zadania";
  const srcBack = src => src.startsWith("m-") ? "#mot-" + src.slice(2) : src.startsWith("d-") ? "#rep-" + src.slice(2) : "#taktyka";
  function zadView(src) { return `<div class="fit drill ztrain"><div class="bar two"><a href="${srcBack(src)}" aria-label="Wróć">${icon(I.back)}</a><div><b>Taktyka</b><span class="sm soft" id="z-sub">${esc(srcLabel(src))}</span></div><span><b id="z-count" class="qc"></b></span></div>
      <div class="lstage"><div id="zboard"></div></div><div class="qdots" id="z-dots"></div>
      <div class="cap" id="z-cap" aria-live="polite"><span id="z-chip" class="chip none"></span><p id="z-text"></p></div><div class="kend" id="z-end" hidden></div></div>
      <div class="deck" id="z-deck"><button id="z-hint" class="wide"><span>Podpowiedź</span></button><button id="z-show" class="wide"><span>Rozwiązanie</span></button></div>`; }
  const zsay = (chip, text, cls = "") => { const c = $("#z-chip"), p = $("#z-text"); if (!p) return; c.textContent = chip; c.className = "chip" + (chip ? "" : " none") + (cls ? " " + cls : ""); p.innerHTML = text; };
  const uciMove = (c, u) => c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  async function startZad(src) { stop(); let list; try { list = await zset(src); } catch { zsay("", "Nie udało się wczytać zadań. Sprawdź połączenie."); return; } if (!$("#zboard")) return;
    Z = { src, list, k: 0, n: 10, ok: 0, d0: elo(), chess: new Chess(), wait: true, done: [] };
    Z.b = playable($("#zboard"), { chess: Z.chess, flip: () => !!Z?.flip, can: () => !!Z && !Z.wait, on: m => zMove(m), label: "Szachownica zadania", hl: () => Z?.hl || [], arrow: () => Z?.arrow || [] });
    $("#z-hint").onclick = () => zHint(); $("#z-show").onclick = () => zShow(); zNext(); }
  function zPick() { const L = log(), e = elo(), skip = new Set(Z.done), fresh = Z.list.filter(p => !(p[0] in L) && !skip.has(p[0])), pool = fresh.length ? fresh : Z.list.filter(p => L[p[0]] === 0 && !skip.has(p[0]));
    if (!pool.length) return null; const near = [...pool].sort((a, b) => Math.abs(a[3] - e) - Math.abs(b[3] - e)).slice(0, 6); return near[Math.floor(Math.random() * near.length)]; }
  async function zNext() { if (!Z) return; const p = Z.k < Z.n ? zPick() : null; if (!p) return zFinish(); Z.p = p; Z.j = 1; Z.miss = false; Z.help = false; Z.hl = []; Z.arrow = []; Z.done.push(p[0]); Z.moves = p[2].split(" ");
    $("#z-end").hidden = true; $("#z-deck").hidden = false; $("#z-cap").hidden = false; $("#z-dots").innerHTML = Array.from({ length: Z.n }, (_, k) => `<i class="${k < Z.k ? "ok" : k === Z.k ? "on" : ""}"></i>`).join(""); $("#z-count").textContent = `${Z.k + 1}/${Z.n}`;
    Z.chess.load(p[1]); Z.flip = Z.chess.turn() === "w"; Z.b.paint(null, { now: true }); Z.wait = true; const side = Z.flip ? "Czarne" : "Białe"; zsay("", `${side} zaczynają. Ranking zadania: ${p[3]}.`); const me = Z; await nap(650); if (Z !== me) return;
    const m = uciMove(Z.chess, Z.moves[0]); Snd.go(m.captured ? "take" : "tock"); Z.hl = [m.from, m.to]; Z.b.paint(m); Z.wait = false; zsay("Twój ruch", `Grasz ${Z.flip ? "czarnymi" : "białymi"}. Znajdź najlepszy ruch.`, "ask"); }
  async function zMove(m) { const want = Z.moves[Z.j], u = m.from + m.to + (m.promotion || ""), c = Z.chess; Z.wait = true;
    const ok = u === want || (() => { const t = new Chess(c.fen()); t.move(m); return t.in_checkmate(); })();
    if (!ok) { Z.miss = true; Snd.go("bad"); Z.b.paint(null, { now: true }); Z.b.tint([[m.to, "#e2553b9e"]]); zsay("Nie ten", `${esc(m.san)} nie działa. Spróbuj jeszcze raz.`, "bad"); setTimeout(() => { if (Z && !Z.over) { Z.b.tint(Z.hl.map(s => [s, "#f6c1509e"])); Z.wait = false; } }, 700); return; }
    const mv = c.move(m); Snd.go(mv.captured ? "take" : "tock"); Z.hl = [mv.from, mv.to]; Z.arrow = []; Z.b.paint(mv); Z.j++;
    if (Z.j >= Z.moves.length || c.in_checkmate()) return zSolved();
    zsay("Dobrze", "Tak jest. Przeciwnik odpowiada…", "good"); const me = Z; await nap(520); if (Z !== me) return;
    const r = uciMove(c, Z.moves[Z.j]); Snd.go(r.captured ? "take" : "tock"); Z.hl = [r.from, r.to]; Z.b.paint(r); Z.j++; Z.wait = false; zsay("Twój ruch", "Dalej: znajdź kolejny ruch.", "ask"); }
  function zHint() { if (!Z || Z.wait || Z.over) return; const u = Z.moves[Z.j]; Z.help = true; Snd.go("hint"); if (!Z.hl.includes(u.slice(0, 2)) || Z.hlHint !== Z.j) { Z.hlHint = Z.j; Z.b.tint([...Z.hl.map(s => [s, "#f6c1509e"]), [u.slice(0, 2), "#3f8063b0"]]); zsay("Podpowiedź", "Ruszasz figurą z zaznaczonego pola.", "ask"); } else { Z.arrow = [{ from: u.slice(0, 2), to: u.slice(2, 4) }]; Z.b.arrows(Z.arrow); zsay("Podpowiedź", "Strzałka pokazuje ruch.", "ask"); } }
  async function zShow() { if (!Z || Z.wait || Z.over) return; Z.miss = true; Z.wait = true; const c = Z.chess; while (Z && Z.j < Z.moves.length) { const r = uciMove(c, Z.moves[Z.j]); Snd.go(r.captured ? "take" : "tock"); Z.hl = [r.from, r.to]; Z.b.paint(r); Z.j++; await nap(700); } if (Z) zSolved(true); }
  function zSolved(shown) { const p = Z.p, win = !Z.miss && !Z.help, L = log(); Z.over = true; Z.wait = true; const d = p[0] in L ? 0 : rate(p[3], win); L[p[0]] = win ? 1 : 0; store.set("tak-log", L); if (win) Z.ok++; Z.k++;
    Snd.go(win ? "good" : "hint"); const th = p[4].split(" ").filter(t => M[t] && !["middlegame", "endgame", "opening"].includes(t)).map(mName);
    zsay(win ? "Brawo" : shown ? "Rozwiązanie" : "Rozwiązane", `${win ? "Za pierwszym razem." : shown ? "Tak wyglądało rozwiązanie." : "Rozwiązane, ale z błędem albo podpowiedzią."}${th.length ? ` Motyw: ${esc(th.join(", ").toLowerCase())}.` : ""} Ranking: ${elo()}${d ? ` (${d > 0 ? "+" : ""}${d})` : ""}.`, win ? "good" : "");
    $("#z-deck").hidden = true; const e = $("#z-end"); e.innerHTML = `<div class="btns"><button class="btn gold wide" id="z-next">${Z.k < Z.n ? "Następne zadanie" : "Podsumowanie"}</button><a class="btn line wide" href="https://lichess.org/training/${esc(p[0])}" target="_blank" rel="noopener">To zadanie na Lichess</a></div>`; e.hidden = false; $("#z-next").onclick = () => { Z.over = false; zNext(); }; }
  function zFinish() { if (!Z) return; Snd.go("finale"); $("#z-deck").hidden = true; $("#z-cap").hidden = true; const d = elo() - Z.d0, e = $("#z-end");
    e.innerHTML = Z.k ? `<h2>Seria skończona</h2><ul><li>Za pierwszym razem: ${Z.ok} z ${Z.k}.</li><li>Ranking zadań: ${elo()} (${d >= 0 ? "+" : ""}${d}).</li></ul><div class="btns"><button class="btn gold wide" id="z-more">Jeszcze 10</button><a class="btn line wide" href="${srcBack(Z.src)}">Wróć</a></div>`
      : `<h2>Wszystko rozwiązane</h2><p class="soft">W tym zestawie nie zostały już nowe zadania. Wybierz inny motyw.</p><div class="btns"><a class="btn gold wide" href="#taktyka">Taktyka</a></div>`;
    e.hidden = false; const more = $("#z-more"); if (more) more.onclick = () => { Object.assign(Z, { k: 0, ok: 0, d0: elo() }); zNext(); }; }

  // ---------- KOŃCÓWKI i STRUKTURY: lekcje ----------
  // cel: mat (doprowadź do mata), wygraj (zdobądź hetmana albo zbij wszystko), remis (utrzymaj remis przez `ruchy` ruchów), graj (zagraj `ruchy` dobrych ruchów przeciw Stockfishowi).
  const KON = [
    { id: "kq", roz: "Maty podstawowe", tytul: "Mat hetmanem", fen: "8/8/8/3k4/8/8/8/Q3K3 w - - 0 1", cel: "mat",
      tekst: ["Sam hetman nie zamatuje: potrzebny jest Twój król. Plan ma dwa kroki. Najpierw zamykasz króla przeciwnika w coraz mniejszym prostokącie, potem podprowadzasz swojego króla i dajesz mata na krawędzi.", "Najprostsza metoda: stawiaj hetmana w odległości ruchu skoczka od króla przeciwnika i idź za nim tym samym krokiem. Gdy utknie na krawędzi, przestań ruszać hetmanem i podejdź królem.", "Uważaj na pata. Gdy król przeciwnika stoi przy krawędzi, po każdym ruchu sprawdź, czy ma jeszcze jakieś pole. Pat to remis."] },
    { id: "kr", roz: "Maty podstawowe", tytul: "Mat wieżą", fen: "8/8/8/3k4/8/8/8/4K2R w - - 0 1", cel: "mat",
      tekst: ["Wieża dzieli planszę: odcina króla przeciwnika od części szachownicy, a Twój król go spycha.", "Metoda: gdy królowie stoją naprzeciw siebie z jednym polem przerwy, daj szach wieżą z boku. Król przeciwnika musi się cofnąć o linię. Gdy nie stoją naprzeciw, zrób ruch czekający wieżą wzdłuż tej samej linii, z dala od króla przeciwnika.", "Na krawędzi ta sama sztuczka daje mata: królowie naprzeciw siebie i szach wieżą wzdłuż krawędzi."] },
    { id: "krr", roz: "Maty podstawowe", tytul: "Mat dwiema wieżami", fen: "8/8/8/3k4/8/8/8/R3K2R w - - 0 1", cel: "mat",
      tekst: ["Dwie wieże matują same, bez pomocy króla. Pracują na zmianę jak schodki: jedna pilnuje linii, druga daje szach o linię dalej. Król przeciwnika cofa się aż do krawędzi.", "Gdy król przeciwnika podejdzie do którejś wieży, przenieś ją na drugi koniec tej samej linii, jak najdalej od niego, i graj dalej."] },
    { id: "kbb", roz: "Maty podstawowe", tytul: "Mat dwoma gońcami", fen: "8/8/8/3k4/8/8/8/2B1KB2 w - - 0 1", cel: "mat",
      tekst: ["Dwa gońce stojące obok siebie tworzą ścianę z dwóch przekątnych, przez którą król nie przejdzie. Razem z królem spychasz przeciwnika do rogu, bo tylko tam da się go zamatować.", "Gońce trzymaj blisko siebie i blisko własnego króla. W rogu król przeciwnika ma bardzo mało pól, więc przed każdym ruchem sprawdzaj, czy nie dajesz pata."] },
    { id: "kbn", roz: "Maty podstawowe", tytul: "Mat gońcem i skoczkiem", fen: "8/8/8/3k4/8/8/8/1N2KB2 w - - 0 1", cel: "mat",
      tekst: ["Najtrudniejszy z podstawowych matów: przy najlepszej obronie trwa do 33 ruchów. Mat jest możliwy tylko w rogu tego koloru, po którym chodzi goniec. Tu goniec jest białopolowy, więc celem są rogi a8 i h1.", "Najpierw zepchnij króla na krawędź. Jeśli ucieknie do złego rogu, przeprowadzasz go wzdłuż krawędzi do dobrego: skoczek skacze po polach w kształcie litery W, a goniec i król zamykają mu drogę powrotu.", "To zadanie dla cierpliwych. Gdy się zgubisz, podpowiedź z bazy końcówek pokaże najlepszy ruch."] },
    { id: "kwadrat", roz: "Końcówki pionkowe", tytul: "Reguła kwadratu", fen: "8/8/8/P7/4k3/8/8/K7 b - - 0 1", cel: "remis", ruchy: 6,
      tekst: ["Czy król dogoni wolnego pionka? Narysuj w myślach kwadrat: od pionka do pola przemiany i tyle samo pól w bok. Jeśli król wejdzie do kwadratu, gdy przeciwnik ma ruch, zdąży. Jeśli nie, pionek się przemieni.", "Pionek na swojej drugiej linii może zrobić podwójny krok, więc wtedy licz kwadrat tak, jakby stał linię dalej.", "Grasz czarnymi. Biały pionek biegnie z a5 do a8. Wejdź królem do kwadratu i zatrzymaj go."] },
    { id: "opozycja", roz: "Końcówki pionkowe", tytul: "Opozycja", fen: "8/8/8/4k3/8/3K4/4P3/8 w - - 0 1", cel: "wygraj",
      tekst: ["Opozycja to ustawienie królów naprzeciw siebie z jednym polem przerwy. Ten, kto w takim ustawieniu nie musi się ruszać, ma opozycję: król przeciwnika musi ustąpić i przepuścić Twojego.", "W końcówce król i pionek przeciw królowi zwykle wygrywa ten, kto zdobędzie opozycję. Twój król idzie przed pionkiem, a pionek rusza dopiero wtedy, gdy król zdobędzie miejsce.", "Grasz białymi. Zajmij opozycję i doprowadź pionka do przemiany."] },
    { id: "pola", roz: "Końcówki pionkowe", tytul: "Pola kluczowe", fen: "8/4k3/8/3K4/4P3/8/8/8 w - - 0 1", cel: "wygraj",
      tekst: ["Pionek na 2., 3. lub 4. linii ma trzy pola kluczowe dwie linie przed sobą. Dla pionka e4 to d6, e6 i f6. Gdy Twój król stanie na którymś z nich, wygrywasz bez względu na to, kto ma ruch.", "Pionek na 5. lub 6. linii ma sześć pól kluczowych: trzy przed nim i trzy linię dalej. Wyjątkiem jest pionek wieżowy: jeśli król przeciwnika dotrze do rogu, jest remis.", "Grasz białymi. Doprowadź króla do pola kluczowego i wygraj."] },
    { id: "obrona", roz: "Końcówki pionkowe", tytul: "Obrona opozycją", fen: "8/8/4k3/8/8/4K3/4P3/8 b - - 0 1", cel: "remis", ruchy: 10,
      tekst: ["Bronisz się samym królem przed królem i pionkiem. Stój przed pionkiem i zajmuj opozycję, żeby król przeciwnika nie doszedł do pól kluczowych.", "Gdy musisz się cofnąć, cofaj się prosto do tyłu, na pole przed pionkiem. Wtedy po ruchu króla przeciwnika znów możesz zająć opozycję. Na ostatniej linii ta obrona kończy się patem albo zbiciem pionka.", "Grasz czarnymi. Utrzymaj remis."] },
    { id: "przelom", roz: "Końcówki pionkowe", tytul: "Przełom pionkowy", fen: "7k/ppp5/8/PPP5/8/8/8/7K w - - 0 1", cel: "wygraj",
      tekst: ["Trzy pionki naprzeciw trzech, a królowie daleko. Jeden pionek się poświęca, potem drugi, i trzeci staje się wolny. Ruch środkowym pionkiem zaczyna przełom: po każdym biciu odpowiadasz pchnięciem obok.", "Ten motyw działa tylko wtedy, gdy król przeciwnika nie zdąży wrócić. Zawsze policz kwadrat pionka, który ma się przedrzeć.", "Grasz białymi. Przedrzyj się i zrób hetmana."] },
    { id: "reti", roz: "Końcówki pionkowe", tytul: "Studium Rétiego", fen: "7K/8/k1P5/7p/8/8/8/8 w - - 0 1", cel: "remis", ruchy: 8,
      tekst: ["Słynne studium Richarda Rétiego z 1921 roku. Biały król wydaje się spóźniony wszędzie: nie dogoni pionka h, a czarny król zaraz zbije pionka c. A jednak to remis.", "Klucz: król idzie po przekątnej. Taki ruch jest tak samo szybki jak po prostej, a pozwala gonić dwa cele naraz: zbliża się do pionka h i jednocześnie wspiera własnego pionka c.", "Grasz białymi. Uratuj remis."] },
    { id: "lucena", roz: "Końcówki wieżowe", tytul: "Pozycja Luceny", fen: "1K6/1P2k3/8/8/8/8/2r5/3R4 w - - 0 1", cel: "wygraj",
      tekst: ["Najważniejsza wygrana w końcówkach wieżowych. Twój pionek stoi na 7. linii, Twój król przed nim, a król przeciwnika jest odcięty wieżą. Kłopot w tym, że król nie może wyjść spod pionka, bo wieża przeciwnika daje szachy z boku.", "Rozwiązaniem jest budowa mostu: przesuń wieżę w górę planszy (zwykle na 4. albo 5. linię), wyjdź królem spod pionka i idź w stronę swojej wieży. Gdy przeciwnik skończy szachować z góry, Twoja wieża zasłoni króla, a pionek przejdzie.", "Grasz białymi. Wygraj."] },
    { id: "philidor", roz: "Końcówki wieżowe", tytul: "Pozycja Philidora", fen: "4k3/R7/1r6/3KP3/8/8/8/8 b - - 0 1", cel: "remis", ruchy: 12,
      tekst: ["Najważniejsza obrona w końcówkach wieżowych. Twój król stoi na polu przemiany pionka, a wieżę trzymasz na trzeciej linii od siebie (tu na 6. linii). Dzięki temu król przeciwnika nie wejdzie przed pionka.", "Gdy przeciwnik pchnie pionka na tę linię, wieża od razu idzie na sam dół planszy i szachuje od tyłu. Król przeciwnika nie ma już gdzie się schować, bo pionek nie osłania go od dołu.", "Grasz czarnymi. Utrzymaj remis."] },
    { id: "hetman-d", roz: "Hetman przeciw pionkowi", tytul: "Hetman przeciw pionkowi środkowemu", fen: "K7/8/8/8/8/8/3pk3/7Q w - - 0 1", cel: "wygraj",
      tekst: ["Hetman wygrywa z pionkiem na 7. linii, jeśli to pionek środkowy albo skoczkowy. Szachami i związaniami zmuszasz króla przeciwnika, żeby stanął przed pionkiem, na polu przemiany.", "Wtedy masz jeden wolny ruch i podchodzisz królem o pole bliżej. Powtarzasz to, aż Twój król pomoże hetmanowi zbić pionka albo dać mata.", "Grasz białymi. Wygraj: zbij pionka albo daj mata."] },
    { id: "hetman-c", roz: "Hetman przeciw pionkowi", tytul: "Pionek gońcowy i pat", fen: "7K/8/8/4Q3/8/2k5/2p5/8 b - - 0 1", cel: "remis", ruchy: 12,
      tekst: ["Pionek gońcowy na 7. linii często remisuje z hetmanem, gdy król silniejszej strony jest daleko. Powodem jest pat.", "Stój królem obok pionka i pilnuj pola przemiany. Gdy hetman zablokuje to pole albo zmusi Cię do ustąpienia, nie broń pionka na siłę: idź do rogu. Jeśli hetman zbije wtedy pionka, będzie pat.", "Grasz czarnymi. Masz szach. Utrzymaj remis."] },
  ];
  const STR = [
    { id: "iqp", tytul: "Izolowany pionek", fen: "r1bq1rk1/pp2bppp/2n2n2/2pp4/3P4/2N2NP1/PP2PPBP/R1BQ1RK1 w - - 5 9", linia: "1.d4 d5 2.c4 e6 3.Nc3 c5 4.cxd5 exd5 5.Nf3 Nc6 6.g3 Nf6 7.Bg2 Be7 8.O-O O-O", cel: "graj", ruchy: 10,
      tekst: ["Izolowany pionek nie ma pionków na sąsiednich liniach, więc żaden pionek go nie obroni. Tu taki pionek mają czarne na d5 (obrona Tarrascha).", "Strona z izolowanym pionkiem ma więcej miejsca i otwarte linie: powinna grać aktywnie, na atak, i szukać pchnięcia d5–d4. Strona przeciwna blokuje pole przed pionkiem, najlepiej skoczkiem, wymienia figury i atakuje pionka. Im mniej figur, tym słabszy izolowany pionek."],
      plany: ["Wymień figury, które bronią d5, zwłaszcza gońca e7 i skoczka f6.", "Naciskaj na d5: goniec g2, wieża na linii d, skoczek c3.", "Trzymaj pole d4: tu stanie skoczek."] },
    { id: "karlsbad", tytul: "Struktura karlsbadzka", fen: "r1bqr1k1/pp1nbppp/2p2n2/3p2B1/3P4/2NBPN2/PPQ2PPP/R3K2R w KQ - 2 10", linia: "1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.cxd5 exd5 5.Bg5 Be7 6.e3 O-O 7.Bd3 Nbd7 8.Nf3 c6 9.Qc2 Re8", cel: "graj", ruchy: 10,
      tekst: ["Powstaje po wymianie cxd5 exd5 w gambicie hetmańskim. Białe mają na skrzydle hetmańskim dwa pionki (a i b) przeciw trzem czarnym (a, b i c).", "Plan białych to atak mniejszością: pchnięcia b4 i b5, a po wymianie na c6 czarnym zostaje słaby pionek c6 albo d5. Czarne szukają gry na skrzydle królewskim: skoczek na e4, czasem pchnięcie f5."],
      plany: ["Zrób roszadę i postaw wieżę na b1.", "Pchnij b4 i b5, żeby wymienić na c6.", "Atakuj słaby pionek, który zostanie na c6 albo d5."] },
    { id: "francuski", tytul: "Łańcuch francuski", fen: "r1b1kbnr/pp3ppp/1qn1p3/2ppP3/3P4/P1P2N2/1P3PPP/RNBQKB1R b KQkq - 0 6", linia: "1.e4 e6 2.d4 d5 3.e5 c5 4.c3 Nc6 5.Nf3 Qb6 6.a3", cel: "graj", ruchy: 10,
      tekst: ["Łańcuch białych pionków d4–e5 dzieli planszę na pół. Zasada Nimzowitscha mówi: atakuj łańcuch u podstawy.", "Czarne naciskają na d4: pionek c5, skoczek c6, hetman b6, drugi skoczek przez e7 na f5. Później podważają też e5 pchnięciem f6. Białe mają więcej miejsca na skrzydle królewskim i tam szukają ataku."],
      plany: ["Dołóż nacisk na d4: skoczek przez e7 na f5.", "Rozwiń gońca c8 przez d7.", "Gdy figury stoją, podważ e5 pchnięciem f6."] },
    { id: "kid", tytul: "Łańcuchy królewsko-indyjskie", fen: "r1bq1rk1/ppp2pbp/2np1np1/3Pp3/2P1P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 0 8", linia: "1.d4 Nf6 2.c4 g6 3.Nc3 Bg7 4.e4 d6 5.Nf3 O-O 6.Be2 e5 7.O-O Nc6 8.d5", cel: "graj", ruchy: 10,
      tekst: ["Po d5 centrum jest zablokowane: białe pionki d5 i e4, czarne d6 i e5. Każda strona atakuje tam, gdzie wskazują jej pionki.", "Czarne idą na skrzydło królewskie: skoczek z e7, potem f5, f4, g5 i g4 w stronę białego króla. Białe atakują na skrzydle hetmańskim pchnięciami c5 i b4 przeciw podstawie d6. Liczy się tempo: kto pierwszy dojdzie do celu."],
      plany: ["Wycofaj skoczka na e7, żeby zrobić miejsce pionkowi f.", "Przenieś skoczka f6 (na e8 albo d7) i pchnij f5.", "Potem f4, g5 i g4: atak na białego króla."] },
    { id: "wiszace", tytul: "Wiszące pionki", fen: "rnr3k1/4qpp1/p3b2p/1Bpp4/8/Q3PN2/PP3PPP/2R1K2R w K - 0 16", linia: "1.c4 e6 2.Nf3 d5 3.d4 Nf6 4.Nc3 Be7 5.Bg5 O-O 6.e3 h6 7.Bh4 b6 8.cxd5 Nxd5 9.Bxe7 Qxe7 10.Nxd5 exd5 11.Rc1 Be6 12.Qa4 c5 13.Qa3 Rc8 14.Bb5 a6 15.dxc5 bxc5", cel: "graj", ruchy: 10,
      tekst: ["Wiszące pionki to para c i d (tu c5 i d5) bez pionków na liniach b i e. Razem kontrolują sporo pól w centrum, ale łatwo je zaatakować.", "Strona przeciwna naciska na nie figurami i zmusza jeden z nich do ruchu. Wtedy drugi zostaje słaby, a pole przed nimi trafia w ręce skoczka. Tak grał Fischer w 6. partii meczu ze Spasskim w 1972 roku."],
      plany: ["Zrób roszadę i wycofaj gońca, żeby nie był celem.", "Postaw skoczka na d4: blokuje i atakuje.", "Naciskaj wieżami na linie c i d."] },
    { id: "maroczy", tytul: "Wiązanie Maroczyego", fen: "r1bq1rk1/pp2ppbp/2np1np1/8/2PNP3/2N1B3/PP2BPPP/R2QK2R w KQ - 0 9", linia: "1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4 Bg7 6.Be3 Nf6 7.Nc3 O-O 8.Be2 d6", cel: "graj", ruchy: 10,
      tekst: ["Pionki białych c4 i e4 trzymają pole d5 i hamują pchnięcia b5 i d5 czarnych. Białe mają przestrzeń i grają cierpliwie.", "Białe kończą rozwój, pilnują d5 i powoli zyskują miejsce na skrzydle hetmańskim. Czarne szukają przełomów b5 albo f5 i wymian figur, żeby było im luźniej."],
      plany: ["Zrób roszadę i dokończ rozwój.", "Pilnuj d5: skoczek c3, hetman, czasem goniec.", "Nie wymieniaj figur bez potrzeby: brak miejsca męczy czarne."] },
    { id: "stonewall", tytul: "Holenderski mur", fen: "rnb2rk1/pp2q1pp/2pbpn2/3pNp2/2PP4/1P4P1/P3PPBP/RNBQ1RK1 w - - 3 9", linia: "1.d4 f5 2.c4 Nf6 3.g3 e6 4.Bg2 d5 5.Nf3 c6 6.O-O Bd6 7.b3 Qe7 8.Ne5 O-O", cel: "graj", ruchy: 10,
      tekst: ["Czarne pionki c6, d5, e6 i f5 tworzą mur na białych polach. Czarne zyskują pole e4 dla skoczka i szanse ataku na króla.", "Ceną jest słabe na zawsze pole e5 i zły goniec c8, zamknięty za własnymi pionkami. Białe trzymają skoczka na e5, wymieniają czarnopolowe gońce (Ba3 albo Bf4) i grają na skrzydle hetmańskim."],
      plany: ["Wymień czarnopolowe gońce: Ba3 albo Bf4.", "Trzymaj skoczka na e5 i podeprzyj go drugim.", "Graj na skrzydle hetmańskim: c5 albo cxd5 i nacisk na linię c."] },
    { id: "benoni", tytul: "Struktura Benoni", fen: "rnbq1rk1/pp3pbp/3p1np1/2pP4/4P3/2N2N2/PP2BPPP/R1BQ1RK1 b - - 5 9", linia: "1.d4 Nf6 2.c4 c5 3.d5 e6 4.Nc3 exd5 5.cxd5 d6 6.e4 g6 7.Nf3 Bg7 8.Be2 O-O 9.O-O", cel: "graj", ruchy: 10,
      tekst: ["Białe mają przewagę pionków w centrum (d5 i e4), czarne na skrzydle hetmańskim (a, b i c).", "Czarne przygotowują przełom b5, naciskają wieżą na e4 i wykorzystują długą przekątną gońca g7. Białe chcą pchnąć e5, żeby otworzyć centrum, zanim czarne się rozwiną."],
      plany: ["Wieża na e8: nacisk na e4.", "Przygotuj b5: a6, wieża na b8.", "Rozwiń gońca c8 i skoczka b8 (często przez a6 albo d7)."] },
  ];
  const lesson = id => KON.find(l => l.id === id) || STR.find(l => l.id === id);
  const konDone = () => store.get("kon-done", {});
  const boardFig = (fen, flip, label) => `<div class="kfig">${board(fen, { flip, label })}</div>`;
  const sideOf = fen => fen.split(" ")[1];

  function koncowki() { const d = konDone(), roz = [...new Set(KON.map(l => l.roz))];
    return back("#trening", "Nauka") + `<section class="top"><h1>Końcówki</h1><p class="soft">Najważniejsze pozycje końcówek do zagrania. Przeciwnik gra najlepsze ruchy z bazy końcówek Lichess, a każdy Twój ruch jest od razu sprawdzany.</p></section>
    <div class="lib">${roz.map(r => `<h2>${r}</h2>${KON.filter(l => l.roz === r).map(l => `<a class="lrow" href="#kon-${l.id}"><span><b>${esc(l.tytul)}</b><span class="sm soft">${{ mat: "Daj mata", wygraj: "Wygraj", remis: "Utrzymaj remis" }[l.cel]} ${sideOf(l.fen) === "w" ? "białymi" : "czarnymi"}${d[l.id] ? " · zaliczone" : ""}</span></span><span class="lpc" aria-hidden="true"><i style="width:${d[l.id] ? 100 : 0}%"></i></span></a>`).join("")}`).join("")}</div>`; }
  function srodek() { const d = konDone(), sets = ["kingsideAttack", "queensideAttack", "exposedKing", "sacrifice", "quietMove", "defensiveMove", "intermezzo", "middlegame"];
    return back("#trening", "Nauka") + `<section class="top"><h1>Gra środkowa</h1><p class="soft">Typowe struktury pionkowe i plany, które z nich wynikają. Przy każdej strukturze grasz z pozycji z prawdziwego debiutu przeciw Stockfishowi, a silnik ocenia każdy Twój ruch.</p></section>
    <div class="lib"><h2>Struktury i plany</h2>${STR.map(l => `<a class="lrow" href="#str-${l.id}"><span><b>${esc(l.tytul)}</b><span class="sm soft">Grasz ${sideOf(l.fen) === "w" ? "białymi" : "czarnymi"}${d[l.id] ? " · zaliczone" : ""}</span></span><span class="lpc" aria-hidden="true"><i style="width:${d[l.id] ? 100 : 0}%"></i></span></a>`).join("")}
    <h2 style="margin-top:22px">Taktyka gry środkowej</h2>${sets.map(k => `<a class="lrow" href="#mot-${k}"><span><b>${esc(mName(k))}</b><span class="sm soft">${esc(M[k][1])}</span></span></a>`).join("")}</div>`; }
  function lekcja(id) { const l = lesson(id); if (!l) return back("#trening", "Nauka") + `<section class="top"><h1>Nie ma takiej lekcji</h1></section>`; const str = STR.includes(l), flip = sideOf(l.fen) === "b";
    return back(str ? "#srodek" : "#koncowki", str ? "Gra środkowa" : "Końcówki") + `<section class="top"><h1>${esc(l.tytul)}</h1>${l.linia ? `<p class="sm soft">${esc(l.linia)}</p>` : ""}</section><section class="tight">${boardFig(l.fen, flip, l.tytul)}
      <div class="ktext">${l.tekst.map(p => `<p>${esc(p)}</p>`).join("")}</div>${l.plany ? `<h2>Plan dla ${flip ? "czarnych" : "białych"}</h2><ul class="kplan">${l.plany.map(p => `<li>${esc(p)}</li>`).join("")}</ul>` : ""}
      <a class="btn gold wide" href="#gra-${l.id}">${str ? `Zagraj ${l.ruchy} ruchów` : "Zagraj"}</a>${konDone()[l.id] ? `<p class="sm soft" style="margin-top:10px">Zaliczone. Możesz zagrać ponownie.</p>` : ""}</section>`; }

  // ---------- Ocena pozycji: baza końcówek Lichess (do 7 bierek), dalej Stockfish ----------
  const tbc = new Map(), count = fen => fen.split(" ")[0].replace(/[^a-z]/gi, "").length;
  const cat = c => /cursed|blessed/.test(c || "") ? 0 : /win/.test(c || "") ? 1 : /loss/.test(c || "") ? -1 : c === "draw" ? 0 : null;
  async function tbase(fen) { const k = fen.split(" ").slice(0, 4).join(" "); if (tbc.has(k)) return tbc.get(k); const ac = new AbortController(), t = setTimeout(() => ac.abort(), 6000);
    try { const r = await fetch("https://tablebase.lichess.ovh/standard?fen=" + encodeURIComponent(fen), { signal: ac.signal }); if (!r.ok) throw 0; const j = await r.json(); tbc.set(k, j); return j; } catch { return null; } finally { clearTimeout(t); } }
  // Wynik z punktu widzenia strony na ruchu: v 1 wygrana, 0 remis, -1 przegrana; cp ocena silnika; best najlepszy ruch uci.
  async function judge(fen, deep) { const c = new Chess(fen); if (c.in_checkmate()) return { v: -1, mate: true }; if (c.in_draw() || c.in_stalemate()) return { v: 0, over: true };
    if (count(fen) <= 7 && !deep) { const j = await tbase(fen), v = cat(j?.category); if (j && v != null) return { v, best: j.moves?.[0]?.uci, tb: true }; }
    if (engine.dead) return { v: null }; const r = await Promise.race([engine.ask(fen, deep ? 16 : 18, true, 1, deep ? 900 : 1100), nap(12000).then(() => null)]); if (!r) return { v: null }; const s = (r.cp ?? 0) * (sideOf(fen) === "w" ? 1 : -1);
    return { v: r.m ? Math.sign(s) : s > 280 ? 1 : s < -280 ? -1 : 0, cp: r.m ? Math.sign(s) * 10000 : s, best: r.best }; }
  const pawnsCp = cp => Math.abs(cp) >= 10000 ? (cp > 0 ? "mat" : "mat dla przeciwnika") : `${cp > 0 ? "+" : ""}${(cp / 100).toFixed(1).replace(".", ",")}`;

  // ---------- Gra z lekcji ----------
  let G = null;
  function graView(id) { const l = lesson(id), str = l && STR.includes(l); return `<div class="fit drill ktrain"><div class="bar two"><a href="#${str ? "str" : "kon"}-${esc(id)}" aria-label="Wróć">${icon(I.back)}</a><div><b>${esc(l?.tytul || "Lekcja")}</b><span class="sm soft" id="g-sub"></span></div><span><b id="g-count" class="qc"></b></span></div>
      <div class="lstage"><div id="gboard"></div></div><div class="kstat" id="g-stat" aria-live="polite"></div>
      <div class="cap" id="g-cap" aria-live="polite"><span id="g-chip" class="chip none"></span><p id="g-text"></p></div><div class="kend" id="g-end" hidden></div></div>
      <div class="deck" id="g-deck"><button id="g-hint" class="wide"><span>Podpowiedź</span></button><button id="g-undo" class="wide"><span>Cofnij</span></button><button id="g-reset" class="wide"><span>Od nowa</span></button></div>`; }
  const gsay = (chip, text, cls = "") => { const c = $("#g-chip"), p = $("#g-text"); if (!p) return; c.textContent = chip; c.className = "chip" + (chip ? "" : " none") + (cls ? " " + cls : ""); p.innerHTML = text; };
  const goalText = l => ({ mat: "Daj mata.", wygraj: "Wygraj: zrób hetmana albo zbij wszystko, co ma przeciwnik.", remis: `Utrzymaj remis przez ${l.ruchy} ruchów.`, graj: `Zagraj ${l.ruchy} dobrych ruchów zgodnie z planem.` })[l.cel];
  const stat = (j, l) => { const e = $("#g-stat"); if (!e) return; if (!j || j.v == null) { e.textContent = ""; return; } const me = j.v, src = j.tb ? "Baza końcówek" : "Stockfish";
    e.innerHTML = l.cel === "graj" ? `<span>${src}: ocena ${pawnsCp(j.cp)}</span>` : `<span class="k${me > 0 ? "w" : me < 0 ? "l" : "d"}">${src}: ${me > 0 ? "wygrywasz" : me < 0 ? "przegrywasz" : "remis"}</span>`; };
  async function startGra(id) { stop(); const l = lesson(id); if (!l || !$("#gboard")) return; G = { l, chess: new Chess(l.fen), side: sideOf(l.fen), n: 0, err: 0, help: 0, wait: true, hist: [] };
    G.b = playable($("#gboard"), { chess: G.chess, flip: () => G?.side === "b", can: () => !!G && !G.wait && !G.over, on: m => gMove(m), label: "Szachownica lekcji", hl: () => G?.hl || [], arrow: () => G?.arrow || [] });
    $("#g-hint").onclick = gHint; $("#g-undo").onclick = gUndo; $("#g-reset").onclick = () => startGra(id); $("#g-sub").textContent = `Grasz ${G.side === "w" ? "białymi" : "czarnymi"}`; gCount();
    gsay("", goalText(l) + " Sprawdzam pozycję…"); const j = await judge(l.fen, l.cel === "graj"); if (!G || G.l !== l) return; G.j = j; stat(j, l); G.wait = false;
    gsay("Twój ruch", goalText(l) + (j.v == null ? " Ocena pozycji jest teraz niedostępna, więc nie sprawdzę ruchów." : ""), "ask"); }
  const gCount = () => { const e = $("#g-count"); if (e && G) e.textContent = G.l.ruchy ? `${G.n}/${G.l.ruchy}` : String(G.n); };
  const material = (fen, side) => fen.split(" ")[0].replace(/[^a-z]/gi, "").split("").filter(p => (p === p.toUpperCase()) === (side === "w") && p.toLowerCase() !== "k");
  async function gMove(m) { const g = G, l = g.l, c = g.chess, before = c.fen(), prev = g.j; g.wait = true; g.arrow = [];
    const mv = c.move(m); Snd.go(mv.captured ? "take" : "tock"); g.hl = [mv.from, mv.to]; g.b.paint(mv); gsay("", "Sprawdzam…");
    const after = await judge(c.fen(), l.cel === "graj"); if (G !== g) return; const mine = after.v == null ? null : -after.v, cpMine = after.cp != null ? -after.cp : null;
    // Ocena ruchu: czy nie oddaje wyniku albo (w grze środkowej) nie traci dużo.
    let bad = null; if (mine != null && prev?.v != null) { if (l.cel === "remis" && mine < 0) bad = "Ten ruch przegrywa."; else if (["mat", "wygraj"].includes(l.cel) && mine < 1) bad = mine === 0 ? "Ten ruch wypuszcza wygraną: teraz to remis." : "Ten ruch przegrywa.";
      else if (l.cel === "graj" && prev.cp != null && cpMine != null && prev.cp - cpMine >= 120) bad = `Ten ruch osłabia pozycję: ocena spada z ${pawnsCp(prev.cp)} na ${pawnsCp(cpMine)}.`; }
    if (bad) { g.err++; Snd.go("bad"); gsay("Nie ten", `${esc(mv.san)}: ${bad} Cofam, spróbuj innego ruchu.`, "bad"); await nap(1400); if (G !== g) return; c.undo(); g.hl = []; g.b.paint(null, { now: true }); g.wait = false; gsay("Twój ruch", goalText(l), "ask"); return; }
    g.hist.push(before); g.n++; gCount();
    if (await gEnd(after)) return;
    // Odpowiedź przeciwnika: najlepszy ruch z bazy albo silnika.
    let best = after.best; if (!best && !engine.dead) best = (await engine.ask(c.fen(), 14, true, 1, 600)).best; if (G !== g) return; if (!best) { g.wait = false; gsay("Twój ruch", "Przeciwnik nie ma odpowiedzi z bazy. Graj dalej.", "ask"); return; }
    await nap(380); if (G !== g) return; const r = c.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] }); Snd.go(r.captured ? "take" : "tock"); g.hl = [r.from, r.to]; g.b.paint(r);
    const now = await judge(c.fen(), l.cel === "graj"); if (G !== g) return; g.j = now; stat(now, l); if (await gEnd(now, true)) return; g.wait = false; gsay("Twój ruch", l.ruchy ? `Dobrze. ${goalText(l)}` : "Dobrze. Graj dalej.", "ask"); }
  // Koniec lekcji: mat, przemiana, zbite wszystko, pat albo dość ruchów.
  async function gEnd(j, mineToMove) { const g = G, l = g.l, c = g.chess, fen = c.fen(), opp = g.side === "w" ? "b" : "w";
    if (c.in_checkmate()) return gFinish(!mineToMove, mineToMove ? "Dostałeś mata." : "Mat!");
    if (c.in_draw() || c.in_stalemate()) return gFinish(l.cel === "remis", c.in_stalemate() ? "Pat: remis." : "Remis.");
    if (l.cel === "wygraj" && !mineToMove && j.v === -1 && (!material(fen, opp).length || material(fen, g.side).includes(g.side === "w" ? "Q" : "q") && !material(g.hist[0] || l.fen, g.side).includes(g.side === "w" ? "Q" : "q"))) return gFinish(true, "Wygrana jest już pewna.");
    if (l.ruchy && g.n >= l.ruchy && !mineToMove) return gFinish(true, l.cel === "remis" ? "Remis utrzymany." : "Plan wykonany.");
    return false; }
  function gFinish(ok, why) { const g = G, l = g.l; g.over = true; g.wait = true; $("#g-deck").hidden = true; Snd.go(ok ? "finale" : "bad"); if (ok) { const d = konDone(); d[l.id] = 1; store.set("kon-done", d); }
    const list = STR.includes(l) ? STR : KON, nx = list[list.indexOf(l) + 1], e = $("#g-end");
    gsay(ok ? "Zaliczone" : "Jeszcze raz", `${why} ${ok ? (g.err ? `Pomyłki po drodze: ${g.err}.` : "Bez jednej pomyłki.") : "Spróbuj od nowa."}${g.help ? ` Podpowiedzi: ${g.help}.` : ""}`, ok ? "good" : "bad");
    e.innerHTML = `<div class="btns">${ok && nx ? `<a class="btn gold wide" href="#${list === STR ? "str" : "kon"}-${nx.id}">Następna: ${esc(nx.tytul)}</a>` : ""}<button class="btn ${ok && nx ? "line" : "gold"} wide" id="g-again">Zagraj jeszcze raz</button><a class="btn line wide" href="#${list === STR ? "srodek" : "koncowki"}">Wszystkie lekcje</a></div>`; e.hidden = false; $("#g-again").onclick = () => startGra(l.id); return true; }
  async function gHint() { const g = G; if (!g || g.wait || g.over) return; g.help++; g.wait = true; gsay("", "Szukam najlepszego ruchu…"); const j = g.j?.best ? g.j : await judge(g.chess.fen(), g.l.cel === "graj"); if (G !== g) return; g.wait = false;
    if (!j?.best) { gsay("Twój ruch", "Podpowiedź jest teraz niedostępna.", "ask"); return; } Snd.go("hint"); g.arrow = [{ from: j.best.slice(0, 2), to: j.best.slice(2, 4) }]; g.b.arrows(g.arrow); gsay("Podpowiedź", "Strzałka pokazuje najlepszy ruch.", "ask"); }
  async function gUndo() { const g = G; if (!g || g.wait || g.over || !g.hist.length) return; g.chess.load(g.hist.pop()); g.n--; gCount(); g.hl = []; g.arrow = []; g.b.paint(null, { now: true }); g.wait = true; const j = await judge(g.chess.fen(), g.l.cel === "graj"); if (G !== g) return; g.j = j; stat(j, g.l); g.wait = false; gsay("Twój ruch", goalText(g.l), "ask"); }

  function stop() { Z = null; G = null; }
  // ---------- Trasy ----------
  const ROUTES = [[/^taktyka$/, () => ({ html: taktyka, start: startTaktyka })], [/^mot-(\w+)$/, k => ({ html: () => motyw(k), start: () => startMotyw(k) })], [/^zad-([\w-]+)$/, s => ({ deep: true, html: () => zadView(s), start: () => startZad(s) })],
    [/^koncowki$/, () => ({ html: koncowki })], [/^srodek$/, () => ({ html: srodek })], [/^(?:kon|str)-([\w-]+)$/, id => ({ html: () => lekcja(id) })], [/^gra-([\w-]+)$/, id => ({ deep: true, html: () => graView(id), start: () => startGra(id) })]];
  function match(h) { for (const [re, f] of ROUTES) { const m = h.match(re); if (m) return { tab: "nauka", ...f(m[1]) }; } return null; }
  const deep = h => !!match(h)?.deep;
  function tiles(tile) { const k = Object.keys(konDone()), kon = KON.filter(l => k.includes(l.id)).length, str = STR.filter(l => k.includes(l.id)).length;
    return tile("#taktyka", "#c0812a", "Taktyka", `Tysiące zadań z partii: widełki, związania, maty. Twój ranking: ${elo()}.`) + tile("#srodek", "#4f6fa8", "Gra środkowa", `Struktury pionkowe i plany${str ? ` · ${str} z ${STR.length} zaliczone` : `, ${STR.length} lekcji`}.`) + tile("#koncowki", "#7a5aa6", "Końcówki", `Maty, opozycja, Lucena i Philidor${kon ? ` · ${kon} z ${KON.length} zaliczone` : `, ${KON.length} lekcji`}.`); }
  // Do testów: stan rozwiązywania i gry.
  const peek = () => Z && { fen: Z.chess.fen(), moves: Z.moves, j: Z.j, wait: Z.wait, flip: Z.flip, over: !!Z.over, id: Z.p?.[0] }, gpeek = () => G && { fen: G.chess.fen(), n: G.n, err: G.err, wait: G.wait, over: !!G.over, best: G.j?.best, side: G.side };
  return { match, deep, tiles, stop, zindex, peek, gpeek, KON, STR };
})();
