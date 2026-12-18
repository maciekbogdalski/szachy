"use strict";
// LEKTOR I TRENER.
// Lektor: najpierw nagrania z ElevenLabs zrobione raz przez GitHub Actions (lektor/*.mp3, bez kluczy w telefonie),
// potem ElevenLabs z kluczem zapisanym w tym telefonie, a na końcu głos systemowy.
// Trener: Claude Opus tłumaczy pozycję po polsku, ale konkretne warianty i oceny bierze wyłącznie ze Stockfisha.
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
  function stop() { const c = cur; cur = null; if (c) { c.done = true; cancelAnimationFrame(c.raf); c.fin?.(false); } try { au?.pause(); } catch {} try { speechSynthesis.cancel(); } catch {} }
  // Plik z nagraniem i znakami z czasami (ElevenLabs alignment): [znaki, czasy startu w ms]
  const fromRepo = async t => { const h = kursHash(t); if (!spis?.set?.has(h)) return null; const [a, j] = await Promise.all([fetch(`lektor/${h}.mp3`), fetch(`lektor/${h}.json`).catch(() => null)]); if (!a.ok) return null; return { url: URL.createObjectURL(await a.blob()), al: j?.ok ? await j.json() : null }; };
  const b64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  async function fromApi(t, speed) { const k = keys().el; if (!k || broken) return null; const v = voice()?.id || GEORGE, id = `https://lektor.cache/${kursHash(v + "|" + speed + "|" + t)}`; let box = null; try { box = await caches.open("lektor-el"); const hit = await box.match(id); if (hit) { const j = await hit.json(); return { url: URL.createObjectURL(new Blob([b64(j.a)], { type: "audio/mpeg" })), al: j.al }; } } catch {}
    const r = await fetch(`${EL}/v1/text-to-speech/${v}/with-timestamps?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": k, "content-type": "application/json" }, body: JSON.stringify({ text: t, model_id: MODEL, voice_settings: { stability: .5, similarity_boost: .8, style: .2, use_speaker_boost: true, speed: Math.max(.7, Math.min(1.2, speed)) } }) });
    if (r.status === 401 || r.status === 402 || r.status === 429) { if (r.status !== 429) { broken = true; toast(r.status === 401 ? "Klucz ElevenLabs nie działa. Czyta głos telefonu." : "W ElevenLabs skończyły się znaki. Czyta głos telefonu."); } return null; } if (!r.ok) return null;
    const j = await r.json(), al = j.alignment ? [j.alignment.characters.join(""), j.alignment.character_start_times_seconds.map(x => Math.round(x * 1000))] : null; try { await box?.put(id, new Response(JSON.stringify({ a: j.audio_base64, al }))); } catch {}
    return { url: URL.createObjectURL(new Blob([b64(j.audio_base64)], { type: "audio/mpeg" })), al }; }
  const prepared = new Map(); const get = async (t, speed) => { const key = t + "|" + speed; if (!prepared.has(key)) prepared.set(key, (async () => (await fromRepo(t).catch(() => null)) ?? (await fromApi(t, speed).catch(() => null)))()); const p = prepared.get(key); if (prepared.size > 24) prepared.delete(prepared.keys().next().value); return p; };
  const prefetch = (t, speed = 1) => { if (t && on() && mode() !== "system") get(t, speed); };
  // say: czyta tekst; onChar(i) dostaje numer znaku, który właśnie słychać. Zwraca false, gdy lektor jest wyłączony.
  async function say(t, o = {}) { stop(); if (!t || !on()) return false; const speed = o.speed ?? 1, me = { fin: null, done: false }; cur = me;
    const clip = mode() === "system" ? null : await get(t, mode() === "nagrania" ? 1 : speed); if (me.done) return false;
    if (clip && au) return new Promise(ok => { me.fin = ok; au.src = clip.url; au.playbackRate = mode() === "nagrania" ? speed : 1; try { au.preservesPitch = true; au.webkitPreservesPitch = true; } catch {}
      const tick = () => { if (me.done) return; const ms = au.currentTime * 1000; if (clip.al && o.onChar) { const s = clip.al[1]; let i = 0; while (i + 1 < s.length && s[i + 1] <= ms) i++; o.onChar(Math.round(i * t.length / Math.max(1, clip.al[0].length))); } me.raf = requestAnimationFrame(tick); };
      au.onended = () => { if (!me.done) { me.done = true; cancelAnimationFrame(me.raf); o.onChar?.(t.length); cur = null; ok(true); } }; au.onerror = () => { if (!me.done) { me.done = true; cur = null; ok(true); } };
      au.play().then(() => { me.raf = requestAnimationFrame(tick); }).catch(() => { me.done = true; cur = null; ok(true); }); });
    if (!("speechSynthesis" in window)) return false;
    return new Promise(ok => { me.fin = ok; let end = false; const fin = () => { if (!end) { end = true; if (cur === me) cur = null; ok(true); } }; try { const u = new SpeechSynthesisUtterance(t); u.lang = "pl-PL"; if (sysVoice) u.voice = sysVoice; u.rate = Math.min(1.4, speed); u.onend = u.onerror = fin; u.onboundary = e => o.onChar?.(e.charIndex); speechSynthesis.cancel(); speechSynthesis.speak(u); } catch { fin(); } setTimeout(fin, 2500 + t.length * 95 / speed); }); }
  async function voices() { const k = keys().el; if (!k) return []; const r = await fetch(`${EL}/v1/voices`, { headers: { "xi-api-key": k } }); if (!r.ok) throw new Error(r.status === 401 ? "Klucz ElevenLabs nie działa." : "ElevenLabs nie odpowiada."); const j = await r.json(); return (j.voices || []).map(v => ({ id: v.voice_id, name: v.name, pl: v.labels?.language === "pl" || /polish|polsk/i.test(JSON.stringify(v.labels || {}) + (v.description || "")) || (v.verified_languages || []).some(x => x.language === "pl"), cat: v.category, tag: [v.labels?.gender, v.labels?.accent, v.labels?.use_case ?? v.labels?.description].filter(Boolean).join(", ") })).sort((a, b) => b.pl - a.pl || (a.id === GEORGE ? -1 : b.id === GEORGE ? 1 : 0) || a.name.localeCompare(b.name)); }
  return { say, stop, unlock, prefetch, voices, mode, reload: loadSpis, on, GEORGE, keys, reset: () => { broken = false; prepared.clear(); } }; })();

const Trener = (() => {
  const key = () => store.get("klucze", {}).an, MODEL = "claude-opus-5-5", memo = store.get("trener-pamiec", {});
  const SYS = `Jesteś trenerem szachowym na poziomie mistrza międzynarodowego. Uczysz dwoje amatorów, Maćka i Paolę (ranking około 1500), którzy grają ze sobą na żywo.
Zasady:
1. Konkretne warianty i oceny bierzesz wyłącznie z danych Stockfisha w wiadomości. Nie wymyślasz własnych wariantów, ocen ani ruchów spoza danych.
2. Tłumaczysz idee: plan, strukturę pionków, słabe pola, bezpieczeństwo króla, rozwój i motywy taktyczne (związanie, widełki, podwójny atak, odsłona, przeciążenie). Gdy podano teorię z kursu, odwołujesz się do niej.
3. Mówisz po polsku, naturalnie, jak trener przy szachownicy. Figury nazywasz po polsku (skoczek, goniec, wieża, hetman, król, pionek), pola zwykłym zapisem (f7). Ruchy możesz podać w zapisie z danych, ale zawsze z ludzkim wyjaśnieniem.
4. 3 do 5 krótkich zdań. Bez wstępów, bez list, bez markdown, bez emotikon. Tekst będzie czytany na głos.
5. Gdy ruch ucznia jest dobry albo równorzędny, mówisz to wprost. Nie przesadzasz z pochwałami ani z krytyką.`;
  const pawns = l => (l.m ? `mat w ${l.m} dla ${l.cp > 0 ? "białych" : "czarnych"}` : `${l.cp > 0 ? "+" : ""}${(l.cp / 100).toFixed(2)}`);
  const sanLine = (fen, pv) => { const c = new Chess(fen), out = []; for (const u of (pv || []).slice(0, 7)) { const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); if (!m) break; out.push(m.san); } return out.join(" "); };
  async function engineFacts(fen, depth = 16) { if (engine.dead) return "Silnik niedostępny."; const r = await engine.ask(fen, depth, true, 3, 3000); return (r.lines || []).map((l, i) => `${i + 1}. ${sanLine(fen, l.pv)} (ocena ${pawns(l)})`).join("\n") || "brak"; }
  async function evalAfter(fen) { const c = new Chess(fen); if (c.in_checkmate()) return "mat"; if (c.game_over()) return "remis"; const r = await engine.ask(fen, 15, true, 1, 2000); return `${pawns(r)}, dalej ${sanLine(fen, r.lines?.[0]?.pv)}`; }
  async function call(user) { const k = key(); if (!k) throw new Error("bez klucza"); const h = kursHash(user); if (memo[h]) return memo[h];
    const r = await fetch("https://api.anthropic.com/v1/messages", { method: "POST", headers: { "x-api-key": k, "anthropic-version": "2023-06-01", "content-type": "application/json", "anthropic-dangerous-direct-browser-access": "true" }, body: JSON.stringify({ model: MODEL, max_tokens: 600, system: SYS, messages: [{ role: "user", content: user }] }) });
    if (r.status === 401) throw new Error("Klucz Anthropic nie działa."); if (r.status === 429 || r.status === 529) throw new Error("Trener jest zajęty. Spróbuj za chwilę."); if (!r.ok) throw new Error("Trener nie odpowiedział.");
    const j = await r.json(), text = (j.content || []).filter(c => c.type === "text").map(c => c.text).join(" ").replace(/[*#_`]/g, "").trim(); memo[h] = text; const ks = Object.keys(memo); if (ks.length > 120) delete memo[ks[0]]; store.set("trener-pamiec", memo); return text; }
  const side = fen => (fen.split(" ")[1] === "w" ? "białe" : "czarne");
  // Ruch ucznia był zły: co przeoczył, bez zdradzania właściwego ruchu
  async function why(fen, played, right, ctx = "") { const c = new Chess(fen), m = c.move(played); if (!m) throw new Error("ruch"); const [best, after] = await Promise.all([engineFacts(fen), evalAfter(c.fen())]);
    return call(`Pozycja (FEN): ${fen}\nNa ruchu: ${side(fen)}.\n${ctx}\nUczeń zagrał: ${m.san}. Ocena Stockfisha po tym ruchu: ${after}.\nNajlepsze ruchy według Stockfisha:\n${best}\nRuch z kursu, który uczeń ma znaleźć: ${right} (NIE zdradzaj go).\nWyjaśnij krótko, co jest nie tak z ruchem ucznia albo co przeoczył, i daj jedną wskazówkę, na co zwrócić uwagę. Nie podawaj właściwego ruchu ani pola, na które ma pójść figura.`); }
  // Zagrany ruch w partii: dobry czy zły i dlaczego
  async function move(fenBefore, san, ctx = "") { const c = new Chess(fenBefore), m = c.move(san); if (!m) throw new Error("ruch"); const [best, after] = await Promise.all([engineFacts(fenBefore, 17), evalAfter(c.fen())]);
    return call(`Pozycja przed ruchem (FEN): ${fenBefore}\nNa ruchu: ${side(fenBefore)}.\n${ctx}\nZagrany ruch: ${m.san}. Ocena Stockfisha po nim: ${after}.\nNajlepsze ruchy według Stockfisha przed tym ruchem:\n${best}\nOceń ten ruch i wyjaśnij, o co w nim chodzi. Jeśli był błędem, powiedz, co przeoczono i jaki był lepszy plan według danych silnika.`); }
  // Dowolne pytanie o pozycję
  async function ask(fen, q, ctx = "") { const best = await engineFacts(fen, 17); return call(`Pozycja (FEN): ${fen}\nNa ruchu: ${side(fen)}.\n${ctx}\nNajlepsze ruchy według Stockfisha:\n${best}\nPytanie ucznia: ${q}`); }
  return { on: () => !!key(), why, move, ask }; })();

// USTAWIENIA: klucze i głos. Pola z hasłem, wartości nigdy nie wracają na ekran.
const Glos = { voices: null, err: "",
  sheet() { const k = Lektor.keys(), v = store.get("glos-el", null);
    openSheet(`<h2 tabindex="-1" autofocus>Lektor i trener</h2><p class="soft">Klucze zostają tylko w tym telefonie. Aplikacja wysyła je wyłącznie do ElevenLabs i do Anthropic.</p>
      <p class="lab">Lektor teraz</p><p><b>${{ nagrania: "Nagrania ElevenLabs z GitHuba", elevenlabs: "ElevenLabs z kluczem w telefonie", system: "Głos telefonu", off: "Wyłączony" }[Lektor.mode()]}</b></p>
      <p class="lab">Klucz ElevenLabs</p><input class="field" id="key-el" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.el ? "Zapisany. Wklej nowy, żeby zmienić" : "Wklej klucz API"}">
      ${k.el ? `<p class="lab">Głos</p><div class="voices" id="voices">${this.voices ? this.list(v) : `<p class="sm soft">${esc(this.err || "Wczytuję głosy…")}</p>`}</div>` : ""}
      <p class="lab">Klucz API Anthropic (trener Claude Opus)</p><input class="field" id="key-an" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${k.an ? "Zapisany. Wklej nowy, żeby zmienić" : "Wklej klucz API"}">
      <div class="btns"><button class="btn gold wide" id="keys-save">Zapisz</button>${k.el || k.an ? `<button class="btn line wide bad" id="keys-del">Usuń klucze z telefonu</button>` : ""}</div>`);
    if (k.el && !this.voices) Lektor.voices().then(l => { this.voices = l; if (!store.get("glos-el", null) && l.length) store.set("glos-el", { id: l[0].id, name: l[0].name }); const b = $("#voices"); if (b) b.innerHTML = this.list(store.get("glos-el", null)); }).catch(e => { this.err = e.message; const b = $("#voices"); if (b) b.innerHTML = `<p class="sm bad">${esc(e.message)}</p>`; }); },
  list(v) { return (this.voices || []).slice(0, 30).map(x => `<button class="voice" data-glos="${esc(x.id)}" aria-pressed="${v?.id === x.id}"><b>${esc(x.name)}</b><span class="sm soft">${esc([x.pl ? "polski" : "", x.tag].filter(Boolean).join(", "))}</span></button>`).join("") || `<p class="sm soft">Brak głosów na koncie.</p>`; } };
document.addEventListener("click", e => { const t = e.target.closest("button,a"); if (!t) return;
  if (t.id === "keys-open") { e.preventDefault(); e.stopPropagation(); Glos.sheet(); }
  else if (t.id === "keys-save") { e.stopPropagation(); const k = { ...Lektor.keys() }, el = $("#key-el")?.value.trim(), an = $("#key-an")?.value.trim(); if (el) { k.el = el; Glos.voices = null; Glos.err = ""; } if (an) k.an = an; store.set("klucze", k); Lektor.reset(); if (el || an) toast("Zapisano w tym telefonie."); Glos.sheet(); }
  else if (t.id === "keys-del") { e.stopPropagation(); store.set("klucze", {}); store.set("glos-el", null); Glos.voices = null; Lektor.reset(); try { caches.delete("lektor-el"); } catch {} toast("Usunięto klucze z telefonu."); Glos.sheet(); }
  else if (t.dataset.glos) { e.stopPropagation(); const x = Glos.voices?.find(v => v.id === t.dataset.glos); if (!x) return; store.set("glos-el", { id: x.id, name: x.name }); Lektor.reset(); $$("#voices .voice").forEach(b => b.setAttribute("aria-pressed", b === t)); Lektor.unlock(); Lektor.say("Dzień dobry. Tak będę czytał lekcje debiutów."); } }, true);

// Arkusz trenera: odpowiedź Claude na tle danych Stockfisha, czytana przez lektora, z miejscem na własne pytanie
const Coach = { cur: null,
  open(o) { this.cur = o; if (!Trener.on()) return openSheet(`<h2 tabindex="-1" autofocus>Trener</h2><p class="soft">Trener to Claude Opus, który tłumaczy pozycję na podstawie ocen Stockfisha. Potrzebuje klucza API Anthropic zapisanego w tym telefonie.</p><div class="btns"><button class="btn gold wide" id="keys-open">Wpisz klucz</button></div>`);
    openSheet(`<h2 tabindex="-1" autofocus>Trener</h2><p class="sm soft">${esc(o.title || "")}</p><div class="coach" id="coach-out"><p class="soft"><i class="busy"></i> Stockfish liczy, trener myśli…</p></div>
      <p class="lab">Zapytaj o tę pozycję</p><div class="chips tf">${["Jaki jest plan dla obu stron?", "Co tu jest najważniejsze?", "Jakie są tu pułapki?"].map(q => `<button data-coachq="${esc(q)}">${esc(q)}</button>`).join("")}</div>
      <textarea class="field" id="coach-q" rows="2" placeholder="Twoje pytanie"></textarea><div class="btns"><button class="btn gold wide" id="coach-ask">Zapytaj</button></div>`); this.run(o.run()); },
  async run(p) { const box = $("#coach-out"); if (box) box.innerHTML = `<p class="soft"><i class="busy"></i> Stockfish liczy, trener myśli…</p>`; try { const t = await p; const b = $("#coach-out"); if (b) { b.innerHTML = `<p>${esc(t)}</p>`; Lektor.unlock(); Lektor.say(t, { speed: store.get("tempo-lekcji", 1) }); } } catch (e) { const b = $("#coach-out"); if (b) b.innerHTML = `<p class="bad">${esc(e.message === "bez klucza" ? "Brak klucza Anthropic." : e.message || "Trener nie odpowiedział.")}</p>`; } } };
document.addEventListener("click", e => { const t = e.target.closest("button"); if (!t || !Coach.cur) return;
  if (t.dataset.coachq) { e.stopPropagation(); const q = $("#coach-q"); if (q) q.value = t.dataset.coachq; }
  else if (t.id === "coach-ask") { e.stopPropagation(); const q = $("#coach-q")?.value.trim(); if (!q) return; Coach.run(Trener.ask(Coach.cur.fen, q, Coach.cur.ctx || "")); } }, true);
$("#sheet")?.addEventListener("close", () => { Lektor.stop(); });
