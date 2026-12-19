// Zadania taktyczne z otwartej bazy Lichess (lichess_db_puzzle, licencja CC0).
// Czyta CSV ze standardowego wejścia (zstdcat lichess_db_puzzle.csv.zst | node narzedzia/zadania.mjs).
// Wybiera popularne, dobrze ocenione zadania i rozkłada je równo po rankingu:
//   zadania/m-<motyw>.json   zadania do każdego motywu (widełki, związanie, maty…)
//   zadania/d-<kurs>.json    zadania z partii w danym debiucie (tagi otwarć Lichess → kursy biblioteki)
//   zadania/mix.json         mieszanka na każdy poziom
//   zadania/index.json       liczby i zakresy rankingu
// Zadanie: [id, fen, ruchy uci, ranking, motywy]. Pierwszy ruch wykonuje przeciwnik, potem gra rozwiązujący.
import fs from "node:fs";
import readline from "node:readline";

const ODIR = process.env.OPENINGS_DIR || "chess-openings", OUT = "zadania", MIN_POP = +(process.env.MIN_POP || 85), MIN_PLAYS = +(process.env.MIN_PLAYS || 300), MAX_RD = 90;
const LO = 400, HI = 2900, STEP = 100, buckets = (HI - LO) / STEP, bucketOf = r => Math.max(0, Math.min(buckets - 1, Math.floor((r - LO) / STEP)));
const PER = { motyw: 14, kurs: 7, mix: 90 };
const MOTYWY = ["fork", "pin", "skewer", "discoveredAttack", "doubleCheck", "hangingPiece", "trappedPiece", "attraction", "deflection", "interference", "clearance", "xRayAttack", "intermezzo", "quietMove", "sacrifice", "capturingDefender", "zugzwang", "defensiveMove", "exposedKing", "kingsideAttack", "queensideAttack", "attackingF2F7", "advancedPawn", "promotion", "underPromotion", "enPassant", "castling",
  "mateIn1", "mateIn2", "mateIn3", "mateIn4", "mateIn5", "backRankMate", "smotheredMate", "anastasiaMate", "arabianMate", "bodenMate", "doubleBishopMate", "dovetailMate", "hookMate", "killBoxMate", "vukovicMate", "operaMate", "pillsburysMate", "morphysMate", "balestraMate", "blindSwineMate", "cornerMate", "triangleMate",
  "opening", "middlegame", "endgame", "pawnEndgame", "rookEndgame", "queenEndgame", "bishopEndgame", "knightEndgame", "queenRookEndgame",
  "oneMove", "short", "long", "veryLong", "equality", "master", "masterVsMaster", "superGM"];
const KEEP = new Set(MOTYWY.filter(t => !["short", "long", "veryLong", "oneMove", "equality", "master", "masterVsMaster", "superGM"].includes(t)));
// Stały, ale wymieszany porządek: zadania z różnych partii zamiast pierwszych z pliku.
const prio = id => { let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// ---------- tagi otwarć → kursy biblioteki (ten sam przydział co w biblioteka.mjs) ----------
const CFG = JSON.parse(fs.readFileSync("narzedzia/biblioteka.json", "utf8")), named = CFG.kursy.filter(k => k.wzorzec), rest = CFG.kursy.filter(k => k.reszta != null);
const norm = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]/g, "");
const votes = {}, vote = (key, id) => { (votes[key] ??= {})[id] = (votes[key][id] || 0) + 1; };
for (const f of "abcde") for (const line of fs.readFileSync(`${ODIR}/${f}.tsv`, "utf8").split("\n").slice(1)) { const [, name, pgn] = line.split("\t"); if (!pgn) continue;
  const mv = pgn.replace(/\d+\.\s*/g, "").trim() + " "; let k = named.find(k => new RegExp(k.wzorzec).test(name)); if (!k) k = rest.filter(r => r.reszta === "" || mv.startsWith(r.reszta + " ")).sort((a, b) => b.reszta.length - a.reszta.length)[0]; if (!k) continue;
  const fam = name.split(":")[0], vari = name.split(",")[0]; vote(norm(vari), k.id); vote(norm(fam), k.id); }
const courseOf = {}; for (const [key, v] of Object.entries(votes)) courseOf[key] = Object.entries(v).sort((a, b) => b[1] - a[1])[0][0];
// Lichess i zbiór chess-openings zmieniały nazwy rodzin; stare tagi kierujemy na nowe nazwy.
const ALIAS = [["russiangame", "petrovsdefense"], ["petrovsdefense", "russiangame"], ["spanishgame", "ruylopez"], ["giuocopiano", "italiangamegiuocopiano"], ["englundgambitcomplex", "englundgambit"]];
const courseFor = tags => { const t = tags.split(" ").filter(Boolean).sort((a, b) => b.length - a.length); for (const x of t) { const k = norm(x); for (const key of [k, ...ALIAS.filter(([a]) => k.startsWith(a)).map(([a, b]) => b + k.slice(a.length))]) if (courseOf[key]) return courseOf[key]; } return null; };

// ---------- wybór: w każdym koszyku rankingu kilka zadań o najniższym priorytecie ----------
const pools = {}, add = (key, per, rec) => { const b = bucketOf(rec[3]), p = (pools[key] ??= Array.from({ length: buckets }, () => [])), list = p[b]; if (list.length < per) { list.push(rec); list.sort((x, y) => x.pr - y.pr); } else if (rec.pr < list[per - 1].pr) { list[per - 1] = rec; list.sort((x, y) => x.pr - y.pr); } };
let n = 0, ok = 0; const seenThemes = {}, seenCourses = {}, miss = {};
const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
for await (const line of rl) { if (!n++) continue; const [id, fen, moves, rating, rd, pop, plays, themes, , tags = ""] = line.split(",");
  if (+pop < MIN_POP || +plays < MIN_PLAYS || +rd > MAX_RD || !moves) continue; ok++;
  const th = themes.split(" "), keep = th.filter(t => KEEP.has(t)).join(" "), rec = [id, fen, moves, +rating, keep]; rec.pr = prio(id);
  for (const t of th) if (MOTYWY.includes(t)) { add("m-" + t, PER.motyw, rec); seenThemes[t] = (seenThemes[t] || 0) + 1; }
  if (tags) { const c = courseFor(tags); if (c) { add("d-" + c, PER.kurs, rec); seenCourses[c] = (seenCourses[c] || 0) + 1; } else { const f = tags.split(" ")[0]; miss[f] = (miss[f] || 0) + 1; } }
  add("mix", PER.mix, rec); if (n % 500000 === 0) console.log(`${n} wierszy, ${ok} dobrych`); }

fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT);
const index = { zrodlo: "Lichess puzzle database (CC0)", zbudowano: new Date().toISOString().slice(0, 10), wierszy: n - 1, dobrych: ok, motywy: {}, kursy: {} };
for (const [key, p] of Object.entries(pools)) { const all = p.flat().sort((a, b) => a[3] - b[3]).map(r => r.slice(0, 5)); if (!all.length) continue; fs.writeFileSync(`${OUT}/${key}.json`, JSON.stringify(all));
  const meta = { n: all.length, od: all[0][3], do: all.at(-1)[3] }; if (key.startsWith("m-")) index.motywy[key.slice(2)] = { ...meta, wszystkich: seenThemes[key.slice(2)] }; else if (key.startsWith("d-")) index.kursy[key.slice(2)] = { ...meta, wszystkich: seenCourses[key.slice(2)] }; else index.mix = meta; }
fs.writeFileSync(`${OUT}/index.json`, JSON.stringify(index));
console.log(`Gotowe: ${n - 1} zadań w bazie, ${ok} po filtrach, ${Object.keys(index.motywy).length} motywów, ${Object.keys(index.kursy).length} kursów.`);
console.log("Kursy bez zadań:", CFG.kursy.filter(k => !index.kursy[k.id]).map(k => k.id).join(", ") || "brak");
console.log("Tagi bez kursu:", Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${k} ${v}`).join(", ") || "brak");
