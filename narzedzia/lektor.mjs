// Nagrywa lektora lekcji debiutów w ElevenLabs. Uruchamia go GitHub Actions z kluczem w sekrecie ELEVENLABS_API_KEY,
// więc klucz nigdy nie trafia do kodu strony. Nagrywa tylko teksty, których jeszcze nie ma (nazwa pliku to skrót tekstu).
import fs from "fs"; import vm from "vm"; import { createRequire } from "module";
const require = createRequire(import.meta.url); globalThis.Chess = require("chess.js").Chess;
vm.runInThisContext(fs.readFileSync("kurs.js", "utf8") + ";globalThis.K = { kursNagrania, kursHash };");
const KEY = process.env.ELEVENLABS_API_KEY, API = process.env.ELEVEN_API || "https://api.elevenlabs.io", MODEL = process.env.ELEVEN_MODEL || "eleven_multilingual_v2", GEORGE = "JBFqnCBsd6RMkjVDRZzb";
if (!KEY) { console.log("Brak sekretu ELEVENLABS_API_KEY. Nic nie nagrywam."); process.exit(0); }
const sleep = t => new Promise(f => setTimeout(f, t));
fs.mkdirSync("lektor", { recursive: true });
const old = fs.existsSync("lektor/spis.json") ? JSON.parse(fs.readFileSync("lektor/spis.json", "utf8")) : {};
let voice = process.env.ELEVEN_VOICE_ID || old.voice;
if (!voice) { const r = await fetch(`${API}/v1/voices`, { headers: { "xi-api-key": KEY } }); if (!r.ok) console.log(`Klucz nie ma dostępu do listy głosów (${r.status}), biorę George.`);
  const vs = r.ok ? (await r.json()).voices || [] : [], pl = vs.find(v => v.labels?.language === "pl" || (v.verified_languages || []).some(x => x.language === "pl") || /polish|polsk/i.test(JSON.stringify(v.labels || {})));
  voice = pl?.voice_id ?? (vs.some(v => v.voice_id === GEORGE) ? GEORGE : vs[0]?.voice_id ?? GEORGE); console.log("Głos:", vs.find(v => v.voice_id === voice)?.name ?? voice); }
const fresh = voice !== old.voice || MODEL !== old.model, texts = K.kursNagrania(), want = new Set(); let chars = 0, made = 0;
for (const t of texts) { const h = K.kursHash(t); want.add(h); if (!fresh && fs.existsSync(`lektor/${h}.mp3`)) continue;
  for (let k = 0; k < 5; k++) { const r = await fetch(`${API}/v1/text-to-speech/${voice}/with-timestamps?output_format=mp3_44100_128`, { method: "POST", headers: { "xi-api-key": KEY, "content-type": "application/json" }, body: JSON.stringify({ text: t, model_id: MODEL, voice_settings: { stability: .5, similarity_boost: .8, style: .2, use_speaker_boost: true } }) });
    if (r.status === 429) { await sleep(4000 * (k + 1)); continue; } if (!r.ok) { console.log("Błąd", r.status, (await r.text()).slice(0, 200)); process.exit(r.status === 401 || r.status === 402 ? 1 : 0); }
    const j = await r.json(); fs.writeFileSync(`lektor/${h}.mp3`, Buffer.from(j.audio_base64, "base64")); const a = j.alignment; fs.writeFileSync(`lektor/${h}.json`, JSON.stringify(a ? [a.characters.join(""), a.character_start_times_seconds.map(x => Math.round(x * 1000))] : null)); chars += t.length; made++; break; }
  await sleep(250); }
for (const f of fs.readdirSync("lektor")) { const h = f.replace(/\.(mp3|json)$/, ""); if (f !== "spis.json" && !want.has(h)) fs.unlinkSync(`lektor/${f}`); }
fs.writeFileSync("lektor/spis.json", JSON.stringify({ voice, model: MODEL, files: [...want].filter(h => fs.existsSync(`lektor/${h}.mp3`)) }));
console.log(`Nagrano ${made} nowych fragmentów, ${chars} znaków. Razem ${want.size}.`);
