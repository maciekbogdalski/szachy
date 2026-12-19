"use strict";
// LEKTOR I TRENER.
// Lektor: najpierw nagrania z ElevenLabs zrobione raz przez GitHub Actions (lektor/*.mp3, bez kluczy w telefonie),
// potem ElevenLabs z kluczem zapisanym w tym telefonie, a na końcu głos systemowy.
// Trener: Claude (domyślnie Sonnet 5.5, do wyboru Opus 5.5) tłumaczy pozycję po polsku, ale konkretne warianty i oceny bierze wyłącznie ze Stockfisha.
// Klucze leżą tylko w pamięci tego telefonu i idą wyłącznie do ElevenLabs i Anthropic.
const Lektor = (() => {
  const keys = () => store.get("klucze", {}), EL = "https://api.elevenlabs.io", GEORGE = "JBFqnCBsd6RMkjVDRZzb", MODEL = "eleven_multilingual_v2";
  let spis = null, au = null, cur = null, sysVoice = null, broken = false;
  const SILENT = (() => { const n = 1600, b = new ArrayBuffer(44 + n * 2), v = new DataView(b), w = (o, t) => [...t].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0))); w(0, "RIFF"); v.setUint32(4, 36 + n * 2, true); w(8, "WAVE"); w(12, "fmt "); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 16000, true); v.setUint32(28, 32000, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, n * 2, true); return URL.createObjectURL(new Blob([b], { type: "audio/wav" })); })();
  const loadSpis = async () => { try { const r = await fetch("lektor/spis.json", { cache: "no-cache" }); spis = r.ok ? await r.json() : { files: [] }; spis.set = new Set(spis.files || []); } catch { spis = { set: new Set() }; } };
  loadSpis().then(() => document.dispatchEvent(new Event("lektor-gotowy")));
  const pickSys = () => { try { const v = speechSynthesis.getVoices().filter(v => /^pl/i.test(v.lang)); sysVoice = v.find(v => /premium|enhanced|ulepsz/i.test(v.name)) ?? v.find(v => /zosia|ewa|paulina/i.test(v.name)) ?? v[0] ?? null; } catch {} };
  if ("speechSynthesis" in window) { pickSys(); speechSynthesis.addEventListener?.("voiceschanged", pickSys); }
  const voice = () => store.get("glos-el", null), on = () => store.get("lektor", true);
  const mode = () => (!on() ? "off" : spis?.set?.size ? "nagrania" : keys().el && !broken ? "elevenlabs" : "speechSynthesis" in window ? "system" : "off");
  // Odtwarzanie przez jeden element audio: odblokowany stuknięciem, potem gra kolejne pliki. Tempo bez zmiany wysokości głosu.
  function unlock() { if (!au) { au = new Audio(); au.preload = "auto"; au.playsInline = true; } try { au.src = SILENT; au.play().catch(() => {}); } catch {} try { if ("speechSynthesis" in window) { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } } catch {} }
  function stop() { const c = cur; cur = null; if (c) { c.done = true; cancelAnimationFrame(c.raf); c.fin?.(false); c.wake?.(); } try { au?.pause(); } catch {} try { speechSynthesis.cancel(); } catch {} }
  // Plik z nagraniem i znakami z czasami (ElevenLabs alignment): [znaki, czasy startu w ms]
  const fromRepo = async t => { const h = kursHash(t); if (!spis?.set?.has(h)) return null; const [a, j] = await Promise.all([fetch(`lektor/${h}.mp3`), fetch(`lektor/${h}.json`).catch(() => null)]); if (!a.ok) return null; return { url: URL.createObjectURL(await a.blob()), al: j?.ok ? await j.json() : null }; };
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  // Na żywo (trener) szybszy model Flash, tym samym głosem co nagrania lekcji.
  const LIVE = "eleven_flash_v2_5", voiceId = () => voice()?.id || spis?.voice || GEORGE;
  async function fromApi(t, speed, live) { const k = keys().el; if (!k || broken) return null; const v = voiceId(), model = live ? LIVE : MODEL, id = `https://lektor.cache/${kursHash(v + "|" + model + "|" + speed + "|" + t)}`; let box = null; try { box = await caches.open("lektor-el"); const hit = await box.match(id); if (hit) { const j = await hit.json(); return { url: URL.createObjectURL(new Blob([b64(j.a)], { type: "audio/mpeg" })), al: j.al }; } } catch {}
    const r = await fetch(`${EL}/v1/text-to-speech/${v}/with-timestamps?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": k, "content-type": "application/json" }, body: JSON.stringify({ text: t, model_id: model, voice_settings: { stability: .5, similarity_boost: .8, style: live ? 0 : .2, use_speaker_boost: true, speed: Math.max(.7, Math.min(1.2, speed)) } }) });
    if (r.status === 401 || r.status === 402 || r.status === 429) { if (r.status !== 429) { broken = true; toast(r.status === 401 ? "Klucz ElevenLabs nie działa." : "W ElevenLabs skończyły się znaki."); } return null; } if (!r.ok) return null;
    const j = await r.json(), al = j.alignment ? [j.alignment.characters.join(""), j.alignment.character_start_times_seconds.map(x => Math.round(x * 1000))] : null; try { await box?.put(id, new Response(JSON.stringify({ a: j.audio_base64, al }))); } catch {}
    return { url: URL.createObjectURL(new Blob([b64(j.audio_base64)], { type: "audio/mpeg" })), al }; }
  const prepared = new Map(); const get = async (t, speed, live) => { const key = t + "|" + speed + "|" + !!live; if (!prepared.has(key)) prepared.set(key, (async () => (await fromRepo(t).catch(() => null)) ?? (await fromApi(t, speed, live).catch(() => null)))()); const p = prepared.get(key); if (prepared.size > 24) prepared.delete(prepared.keys().next().value); return p; };
  const prefetch = (t, speed = 1) => { if (t && on() && mode() !== "system") get(t, speed); };
  // Rozgrzewa pamięć podręczną nagraniami całej lekcji, po kolei, żeby kolejne kroki startowały bez czekania.
  async function warm(texts) { if (!on() || !spis?.set?.size) return; for (const t of texts) { const h = kursHash(t); if (!spis.set.has(h)) continue; try { await fetch(`lektor/${h}.mp3`); await fetch(`lektor/${h}.json`); } catch { return; } } }
  // Jedno nagranie przez element audio; onChar(i) dostaje numer słyszanego znaku. Kończy się z końcem nagrania albo po stop().
  const playClip = (me, clip, t, rate, onChar) => new Promise(ok => { let end = false; const fin = r => { if (end) return; end = true; cancelAnimationFrame(me.raf); au.onended = au.onerror = null; ok(r); }; me.fin = fin;
    au.src = clip.url; au.playbackRate = rate; try { au.preservesPitch = true; au.webkitPreservesPitch = true; } catch {}
    const tick = () => { if (end) return; const ms = au.currentTime * 1000; if (clip.al && onChar) { const s = clip.al[1]; let i = 0; while (i + 1 < s.length && s[i + 1] <= ms) i++; onChar(Math.round(i * t.length / Math.max(1, clip.al[0].length))); } me.raf = requestAnimationFrame(tick); };
    au.onended = () => { onChar?.(t.length); fin(true); }; au.onerror = () => fin(true);
    au.play().then(() => { if (!end) me.raf = requestAnimationFrame(tick); }).catch(() => fin(true)); });
  const playSys = (me, t, speed, onChar) => new Promise(ok => { let end = false; const fin = r => { if (!end) { end = true; ok(r); } }; me.fin = fin; try { const u = new SpeechSynthesisUtterance(t); u.lang = "pl-PL"; if (sysVoice) u.voice = sysVoice; u.rate = Math.min(1.4, speed); u.onend = u.onerror = () => fin(true); u.onboundary = e => onChar?.(e.charIndex); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { fin(true); } setTimeout(() => fin(true), 2500 + t.length * 95 / speed); });
  // say: czyta tekst. Zwraca false, gdy nic nie zabrzmiało. Głos telefonu gra tylko wtedy, gdy nie ma nagrań ani klucza ElevenLabs.
  async function say(t, o = {}) { stop(); if (!t || !on()) return false; const speed = o.speed ?? 1, me = { fin: null, done: false }, m = mode(), rec = m === "nagrania" && !o.live; cur = me;
    const clip = m === "system" ? null : await get(t, rec ? 1 : speed, o.live); if (me.done) return false;
    let r = false; if (clip && au) r = await playClip(me, clip, t, rec ? speed : 1, o.onChar); else if (m === "system" && "speechSynthesis" in window) r = await playSys(me, t, speed, o.onChar);
    if (cur === me) cur = null; return r; }
  // talk: mowa na żywo zdanie po zdaniu (trener). Następne zdanie syntezuje się, gdy poprzednie jeszcze brzmi.
  function talk(o = {}) { stop(); const me = { fin: null, done: false, wake: null }, m = mode(), q = [], speed = o.speed ?? 1; let ended = false; cur = me;
    const voiced = on() && (m === "system" ? "speechSynthesis" in window : !!au && !!keys().el && !broken);
    const done = (async () => { while (!me.done) { if (!q.length) { if (ended) break; await new Promise(r => { me.wake = r; }); me.wake = null; continue; }
        const it = q.shift(), clip = await it.clip; if (me.done) break; if (clip && au) await playClip(me, clip, it.s, 1, null); else if (m === "system") await playSys(me, it.s, speed, null); }
      if (cur === me) cur = null; })();
    return { voiced, done, push(s) { s = (s || "").trim(); if (!s || !voiced || me.done) return; q.push({ s, clip: m === "system" ? Promise.resolve(null) : get(s, speed, true) }); me.wake?.(); }, end() { ended = true; me.wake?.(); }, stop() { if (cur === me) stop(); } }; }
  // feed(talk): przyjmuje tekst rosnący w trakcie odpowiedzi i oddaje do czytania tylko pełne zdania.
  const parts = t => t.split(/(?<=[.!?…])\s+(?=[A-ZĄĆĘŁŃÓŚŹŻ0-9„"])/);
  const feed = tk => { let n = 0; return (text, fin) => { const p = parts(text || ""), upto = fin ? p.length : p.length - 1; for (; n < upto; n++) tk.push(kursGlos(p[n])); if (fin) tk.end(); }; };
  async function voices() { const k = keys().el; if (!k) return []; const r = await fetch(`${EL}/v1/voices`, { headers: { "xi-api-key": k } }); if (!r.ok) throw new Error(r.status === 401 ? "Klucz ElevenLabs nie działa." : "ElevenLabs nie odpowiada."); const j = await r.json(); return (j.voices || []).map(v => ({ id: v.voice_id, name: v.name, pl: v.labels?.language === "pl" || /polish|polsk/i.test(JSON.stringify(v.labels || {}) + (v.description || "")) || (v.verified_languages || []).some(x => x.language === "pl"), cat: v.category, tag: [v.labels?.gender, v.labels?.accent, v.labels?.use_case ?? v.labels?.description].filter(Boolean).join(", ") })).sort((a, b) => b.pl - a.pl || (a.id === GEORGE ? -1 : b.id === GEORGE ? 1 : 0) || a.name.localeCompare(b.name)); }
  return { say, talk, feed, warm, stop, unlock, prefetch, voices, mode, voiceId, reload: loadSpis, on, GEORGE, keys, reset: () => { broken = false; prepared.clear(); } }; })();

// Tekst rośnie równo, litera po literze (szybciej, gdy zaległość rośnie), zamiast skokami po kawałkach ze strumienia.
function smoother(apply) { let want = "", shown = 0, fin = false, raf = 0, last = 0; const tick = now => { raf = 0; const dt = last ? Math.min(80, now - last) : 16; last = now; const rate = Math.max(55, (want.length - shown) * 3.2); shown = Math.min(want.length, shown + Math.max(1, Math.round(rate * dt / 1000))); apply(want.slice(0, shown), fin && shown === want.length); if (shown < want.length) raf = requestAnimationFrame(tick); else last = 0; };
  return (t, f) => { if (!t.startsWith(want.slice(0, Math.min(shown, t.length)))) shown = 0; want = t; fin = f; if (!raf) raf = requestAnimationFrame(tick); }; }
const Trener = (() => {
  const key = () => store.get("klucze", {}).an, memo = store.get("trener-pamiec", {});
  // Szybki: Sonnet 5.5 bez myślenia przed odpowiedzią przy błędach w lekcji, z krótkim myśleniem w analizie. Dokładny: Opus 5.5 (myśli zawsze, wolniejszy).
  const MODELS = { szybki: { id: "claude-sonnet-5-5", name: "Sonnet 5.5" }, dokladny: { id: "claude-opus-5-5", name: "Opus 5.5" } }, pick = () => MODELS[store.get("trener-model", "szybki")] || MODELS.szybki;
  const setup = (m, kind) => m.id === "claude-opus-5-5" ? { output_config: { effort: "low" } } : { output_config: { effort: "low" }, thinking: { type: "between_tools" } };
  let tap = null, warming = null, nextWarm = null, stageFn = null; const stage = t => { try { stageFn?.(t); } catch {} }; const facts = new Map(), take = () => { const f = tap; tap = null; return f; }, clean = t => t.replace(/[*#_`]/g, "").replace(/\s+/g, " ").trim();
  const SYS = `Jesteś trenerem szachowym na poziomie mistrza międzynarodowego. Uczysz dwoje amatorów, Maćka i Paolę (ranking około 1500), którzy grają ze sobą na żywo.
Zasady:
1. Konkretne warianty i oceny bierzesz wyłącznie z danych Stockfisha w wiadomości. Nie wymyślasz własnych wariantów, ocen ani ruchów spoza danych.
2. Tłumaczysz idee: plan, strukturę pionków, słabe pola, bezpieczeństwo króla, rozwój i motywy taktyczne (związanie, widełki, podwójny atak, odsłona, przeciążenie). Gdy podano teorię z kursu, odwołujesz się do niej.
3. Mówisz po polsku, naturalnie, jak trener przy szachownicy. Figury nazywasz po polsku (skoczek, goniec, wieża, hetman, król, pionek), pola zwykłym zapisem (f7). Ruchy możesz podać w zapisie z danych, ale zawsze z ludzkim wyjaśnieniem.
4. 2 do 4 krótkich zdań. Bez wstępów, bez list, bez markdown, bez emotikon. Tekst będzie czytany na głos.
5. Gdy ruch ucznia jest dobry albo równorzędny, mówisz to wprost. Nie przesadzasz z pochwałami ani z krytyką.
6. Gdy dane podają bilans materiału po wariancie silnika, opierasz na nim wyjaśnienie, co uczeń traci.`;
  const pawns = l => (l.m ? `mat w ${l.m} dla ${l.cp > 0 ? "białych" : "czarnych"}` : `${l.cp > 0 ? "+" : ""}${(l.cp / 100).toFixed(2)}`);
  const sanLine = (fen, pv) => { const c = new Chess(fen), out = []; for (const u of (pv || []).slice(0, 7)) { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (!m) break; out.push(m.san); } return out.join(" "); };
  async function engineFacts(fen, depth = 14, time = 1500) { if (engine.dead) return "Silnik niedostępny."; const r = await engine.ask(fen, depth, true, 3, time); return (r.lines || []).map((l, i) => `${i + 1}. ${sanLine(fen, l.pv)} (ocena ${pawns(l)})`).join("\n") || "brak"; }
  async function evalAfter(fen, side) { const c = new Chess(fen); if (c.in_checkmate()) return "mat"; if (c.game_over()) return "remis"; const r = await engine.ask(fen, 12, true, 1, 800), pv = r.lines?.[0]?.pv || [], d = swing(fen, pv, side);
    return `${pawns(r)}, dalej ${sanLine(fen, pv)}${d <= -1 ? `. Bilans materiału po tym wariancie: ${side === "w" ? "białe" : "czarne"} tracą ${lost(-d)}` : ""}`; }
  const lost = d => { const out = []; for (const [v, one, two] of [[9, "hetmana", "dwa hetmany"], [5, "wieżę", "dwie wieże"], [3, "lekką figurę", "dwie lekkie figury"], [1, "pionka", "dwa pionki"]]) { const n = Math.floor(d / v); if (n) { out.push(n === 1 ? one : n === 2 ? two : `${n} × ${one}`); d -= n * v; } } return out.length > 1 ? out.slice(0, -1).join(", ") + " i " + out.at(-1) : out[0]; };
  // Bilans materiału strony side po wariancie silnika (do 6 półruchów): ujemny, gdy ta strona traci.
  const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, mat = (c, side) => c.board().flat().reduce((s, x) => s + (x ? (x.color === side ? 1 : -1) * VAL[x.type] : 0), 0);
  function swing(fen, pv, side) { try { const c = new Chess(fen), a = mat(c, side); for (const u of pv.slice(0, 6)) if (!c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) break; return mat(c, side) - a; } catch { return 0; } }
  // Linie Stockfisha liczone z wyprzedzeniem, gdy uczeń jeszcze myśli nad ruchem: po błędzie zostaje tylko ocena jego ruchu i odpowiedź Opusa.
  const factsOf = fen => { if (!facts.has(fen)) { facts.set(fen, engineFacts(fen).catch(e => { facts.delete(fen); throw e; })); if (facts.size > 40) facts.delete(facts.keys().next().value); } return facts.get(fen); };
  function warm(fen) { if (!key() || engine.dead || !fen || facts.has(fen)) return; if (warming) { nextWarm = fen; return; } warming = factsOf(fen).catch(() => {}).finally(() => { warming = null; const n = nextWarm; nextWarm = null; if (n) warm(n); }); }
  async function call(user, on, kind = "deep") { const k = key(); if (!k) throw new Error("bez klucza"); stage("Trener pisze…"); const m = pick(), h = kursHash(m.id + "|" + kind + "|" + user); if (memo[h]) { on?.(memo[h], true); return memo[h]; } const t0 = performance.now(); let first = 0;
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": k, "anthropic-version": "2026-10-21", "content-type": "application/json", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: m.id, max_tokens: 2000, stream: true, system: SYS, messages: [{ role: "user", content: user }], ...setup(m, kind) }) });
    if (r.status === 401) throw new Error("Klucz Anthropic nie działa."); if (r.status === 429 || r.status === 529) throw new Error("Trener jest zajęty. Spróbuj za chwilę."); if (!r.ok) throw new Error("Trener nie odpowiedział.");
    // Odpowiedź płynie strumieniem (SSE): tekst pojawia się i jest czytany zdanie po zdaniu, zanim trener skończy.
    let text = ""; if (!r.body || !/event-stream/.test(r.headers.get("content-type") || "")) { const j = await r.json(); text = (j.content || []).filter(c => c.type === "text").map(c => c.text).join(" "); }
    else { const rd = r.body.getReader(), dec = new TextDecoder(); let buf = ""; for (;;) { const { value, done } = await rd.read(); if (done) break; buf += dec.decode(value, { stream: true }); let i;
      while ((i = buf.indexOf("\n")) >= 0) { const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (!line.startsWith("data:")) continue; let ev; try { ev = JSON.parse(line.slice(5)); } catch { continue; }
        if (ev.type === "content_block_delta" && ev.delta?.type === "text_delta") { if (!first) first = performance.now() - t0; text += ev.delta.text; on?.(clean(text), false); } else if (ev.type === "error") throw new Error(ev.error?.type === "overloaded_error" ? "Trener jest zajęty. Spróbuj za chwilę." : "Trener nie odpowiedział."); } } }
    text = clean(text); if (!text) throw new Error("Trener nie odpowiedział."); const czas = store.get("trener-czas", {}); czas[m.id] = Math.round(first || performance.now() - t0); store.set("trener-czas", czas); on?.(text, true); memo[h] = text; const ks = Object.keys(memo); if (ks.length > 120) delete memo[ks[0]]; store.set("trener-pamiec", memo); return text; }
  const side = fen => (fen.split(" ")[1] === "w" ? "białe" : "czarne");
  // Ruch ucznia był zły: co przeoczył, bez zdradzania właściwego ruchu
  async function why(fen, played, right, ctx = "", on) { on = on || take(); const c = new Chess(fen), m = c.move(played); if (!m) throw new Error("ruch"); stage("Stockfish liczy…"); const [best, after] = await Promise.all([factsOf(fen), evalAfter(c.fen(), m.color)]);
    return call(`Pozycja (FEN): ${fen}\nNa ruchu: ${side(fen)}.\n${ctx}\nUczeń zagrał: ${m.san}. Ocena Stockfisha po tym ruchu: ${after}.\nNajlepsze ruchy według Stockfisha:\n${best}\nRuch z kursu, który uczeń ma znaleźć: ${right} (NIE zdradzaj go).\nWyjaśnij krótko, co jest nie tak z ruchem ucznia albo co przeoczył, i daj jedną wskazówkę, na co zwrócić uwagę. Nie podawaj właściwego ruchu ani pola, na które ma pójść figura.`, on, "quick"); }
  // Zagrany ruch w partii: dobry czy zły i dlaczego
  async function move(fenBefore, san, ctx = "", on) { on = on || take(); const c = new Chess(fenBefore), m = c.move(san); if (!m) throw new Error("ruch"); stage("Stockfish liczy…"); const [best, after] = await Promise.all([facts.has(fenBefore) ? factsOf(fenBefore) : engineFacts(fenBefore, 14, 1200), evalAfter(c.fen(), m.color)]);
    return call(`Pozycja przed ruchem (FEN): ${fenBefore}\nNa ruchu: ${side(fenBefore)}.\n${ctx}\nZagrany ruch: ${m.san}. Ocena Stockfisha po nim: ${after}.\nNajlepsze ruchy według Stockfisha przed tym ruchem:\n${best}\nOceń ten ruch i wyjaśnij, o co w nim chodzi. Jeśli był błędem, powiedz, co przeoczono i jaki był lepszy plan według danych silnika.`, on); }
  // Dowolne pytanie o pozycję
  async function ask(fen, q, ctx = "", on) { on = on || take(); stage("Stockfish liczy…"); const best = await (facts.has(fen) ? factsOf(fen) : engineFacts(fen, 14, 1200)); return call(`Pozycja (FEN): ${fen}\nNa ruchu: ${side(fen)}.\n${ctx}\nNajlepsze ruchy według Stockfisha:\n${best}\nPytanie ucznia: ${q}`, on); }
  return { on: () => !!key(), name: () => pick().name, models: MODELS, why, move, ask, warm, boot: () => { if (key()) engine.start(); }, listen: f => { tap = f; }, stage: f => { stageFn = f; } }; })();

// USTAWIENIA: klucze i głos. Pola z hasłem, wartości nigdy nie wracają na ekran.
const Glos = { voices: null, err: "",
  sheet() { const k = Lektor.keys(), v = store.get("glos-el", null);
    openSheet(`<h2 tabindex="-1" autofocus>Lektor i trener</h2><p class="soft">Klucze zostają tylko w tym telefonie. Aplikacja wysyła je wyłącznie do ElevenLabs i do Anthropic.</p>
      <p class="lab">Lektor teraz</p><p><b>${{ nagrania: "Nagrania ElevenLabs z GitHuba", elevenlabs: "ElevenLabs z kluczem w telefonie", system: "Głos telefonu", off: "Wyłączony" }[Lektor.mode()]}</b></p>
      <p class="lab">Klucz ElevenLabs</p><p class="sm soft">Lekcje grają z nagrań. Klucz w telefonie potrzebny jest tylko po to, żeby trener mówił tym samym głosem. Bez niego trener odpowiada tekstem.</p><input class="field" id="key-el" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.el ? "Zapisany. Wklej nowy, żeby zmienić" : "Wklej klucz API"}">
      ${k.el ? `<p class="lab">Głos</p><div class="voices" id="voices">${this.voices ? this.list(v || { id: Lektor.voiceId() }) : `<p class="sm soft">${esc(this.err || "Wczytuję głosy…")}</p>`}</div>` : ""}
      <p class="lab">Klucz API Anthropic (trener Claude)</p><input class="field" id="key-an" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.an ? "Zapisany. Wklej nowy, żeby zmienić" : "Wklej klucz API"}">
      <p class="lab">Trener</p><div class="chips tf">${Object.entries(Trener.models).map(([id, m]) => `<button data-tmodel="${id}" aria-pressed="${store.get("trener-model", "szybki") === id}">${id === "szybki" ? "Szybki" : "Dokładny"} · ${m.name}</button>`).join("")}</div>
      <p class="sm soft">Szybki odpowiada niemal od razu i wystarcza do błędów w lekcjach. Dokładny myśli dłużej nad każdą odpowiedzią.${(() => { const c = store.get("trener-czas", {}), l = Object.values(Trener.models).filter(m => c[m.id]).map(m => `${m.name} ${(c[m.id] / 1000).toFixed(1).replace(".", ",")} s`); return l.length ? ` Ostatnio do pierwszego słowa: ${l.join(", ")}.` : ""; })()}</p>
      <div class="btns"><button class="btn gold wide" id="keys-save">Zapisz</button>${k.el || k.an ? `<button class="btn line wide bad" id="keys-del">Usuń klucze z telefonu</button>` : ""}</div>`);
    if (k.el && !this.voices) Lektor.voices().then(l => { this.voices = l; if (!store.get("glos-el", null) && Lektor.mode() !== "nagrania" && l.length) store.set("glos-el", { id: l[0].id, name: l[0].name }); const b = $("#voices"); if (b) b.innerHTML = this.list(store.get("glos-el", null) || { id: Lektor.voiceId() }); }).catch(e => { this.err = e.message; const b = $("#voices"); if (b) b.innerHTML = `<p class="sm bad">${esc(e.message)}</p>`; }); },
  list(v) { return (this.voices || []).slice(0, 30).map(x => `<button class="voice" data-glos="${esc(x.id)}" aria-pressed="${v?.id === x.id}"><b>${esc(x.name)}</b><span class="sm soft">${esc([x.pl ? "polski" : "", x.tag].filter(Boolean).join(", "))}</span></button>`).join("") || `<p class="sm soft">Brak głosów na koncie.</p>`; } };
document.addEventListener("click", e => { const t = e.target.closest("button,a"); if (!t) return;
  if (t.id === "keys-open") { e.preventDefault(); e.stopPropagation(); Glos.sheet(); }
  else if (t.id === "keys-save") { e.stopPropagation(); const k = { ...Lektor.keys() }, el = $("#key-el")?.value.trim(), an = $("#key-an")?.value.trim(); if (el) { k.el = el; Glos.voices = null; Glos.err = ""; } if (an) k.an = an; store.set("klucze", k); Lektor.reset(); if (el || an) toast("Zapisano w tym telefonie."); Glos.sheet(); }
  else if (t.id === "keys-del") { e.stopPropagation(); store.set("klucze", {}); store.set("glos-el", null); Glos.voices = null; Lektor.reset(); try { caches.delete("lektor-el"); } catch {} toast("Usunięto klucze z telefonu."); Glos.sheet(); }
  else if (t.dataset.tmodel) { e.stopPropagation(); store.set("trener-model", t.dataset.tmodel); $$("[data-tmodel]").forEach(b => b.setAttribute("aria-pressed", b === t)); }
  else if (t.dataset.glos) { e.stopPropagation(); const x = Glos.voices?.find(v => v.id === t.dataset.glos); if (!x) return; store.set("glos-el", { id: x.id, name: x.name }); Lektor.reset(); $$("#voices .voice").forEach(b => b.setAttribute("aria-pressed", b === t)); Lektor.unlock(); Lektor.say("Dzień dobry. Tak będę czytał lekcje debiutów."); } }, true);

// Arkusz trenera: odpowiedź Claude na tle danych Stockfisha, czytana przez lektora, z miejscem na własne pytanie
const Coach = { cur: null,
  open(o) { this.cur = o; if (!Trener.on()) return openSheet(`<h2 tabindex="-1" autofocus>Trener</h2><p class="soft">Trener to Claude, który tłumaczy pozycję na podstawie ocen Stockfisha. Potrzebuje klucza API Anthropic zapisanego w tym telefonie.</p><div class="btns"><button class="btn gold wide" id="keys-open">Wpisz klucz</button></div>`);
    openSheet(`<h2 tabindex="-1" autofocus>Trener</h2><p class="sm soft">${esc(o.title || "")}</p><div class="coach" id="coach-out"><p class="soft"><i class="busy"></i> Stockfish liczy, trener myśli…</p></div>
      <p class="lab">Zapytaj o tę pozycję</p><div class="chips tf">${["Jaki jest plan dla obu stron?", "Co tu jest najważniejsze?", "Jakie są tu pułapki?"].map(q => `<button data-coachq="${esc(q)}">${esc(q)}</button>`).join("")}</div>
      <textarea class="field" id="coach-q" rows="2" placeholder="Twoje pytanie"></textarea><div class="btns"><button class="btn gold wide" id="coach-ask">Zapytaj</button></div>`); this.run(o.run); },
  // Odpowiedź pojawia się w trakcie pisania i jest czytana zdanie po zdaniu głosem lektora (z kluczem ElevenLabs), bez głosu telefonu.
  run(fn) { const box = $("#coach-out"), me = this.ticket = {}; if (box) box.innerHTML = `<p class="soft"><i class="busy"></i> Stockfish liczy, trener myśli…</p>`; Lektor.unlock(); const tk = Lektor.talk({ speed: store.get("tempo-lekcji", 1) }), read = Lektor.feed(tk);
    // Tekst płynie równo, litera po literze (szybciej, gdy zaległość rośnie), w jednym węźle tekstu: bez przerysowywania i migotania.
    let want = "", shown = 0, done = false, raf = 0, last = 0, node = null;
    const tick = now => { raf = 0; if (this.ticket !== me) return; const b = $("#coach-out"); if (!b) return; if (!node) { b.innerHTML = `<p class="live"><span></span><i class="caret"></i></p>`; node = b.querySelector(".live span"); }
      const dt = last ? Math.min(80, now - last) : 16; last = now; const back = want.length - shown, rate = Math.max(55, back * 3.2); shown = Math.min(want.length, shown + Math.max(1, Math.round(rate * dt / 1000)));
      node.textContent = want.slice(0, shown); if (shown < want.length) raf = requestAnimationFrame(tick); else if (done) { b.querySelector(".caret")?.remove(); b.insertAdjacentHTML("beforeend", `<p class="sm soft">${esc(Trener.name())}</p>`); } else last = 0; };
    Trener.listen((t, fin) => { if (this.ticket !== me) return; if (!t.startsWith(want.slice(0, Math.min(shown, t.length)))) shown = 0; want = t; done = fin; if (!raf) raf = requestAnimationFrame(tick); read(t, fin); });
    Trener.stage(s => { if (this.ticket !== me || node) return; const b = $("#coach-out"); if (b) b.innerHTML = `<p class="soft"><i class="busy"></i> ${s}</p>`; });
    let p; try { p = fn(); } catch (e) { p = Promise.reject(e); } Trener.listen(null);
    p.catch(e => { tk.end(); if (this.ticket !== me) return; const b = $("#coach-out"); if (b) b.innerHTML = `<p class="bad">${esc(e.message === "bez klucza" ? "Brak klucza Anthropic." : e.message || "Trener nie odpowiedział.")}</p>`; }); } };
document.addEventListener("click", e => { const t = e.target.closest("button"); if (!t || !Coach.cur) return;
  if (t.dataset.coachq) { e.stopPropagation(); const q = $("#coach-q"); if (q) q.value = t.dataset.coachq; }
  else if (t.id === "coach-ask") { e.stopPropagation(); const q = $("#coach-q")?.value.trim(); if (!q) return; Coach.run(() => Trener.ask(Coach.cur.fen, q, Coach.cur.ctx || "")); } }, true);
$("#sheet")?.addEventListener("close", () => { Lektor.stop(); });
