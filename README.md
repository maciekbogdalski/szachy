# Szachy

Wynik, partie i statystyki meczu szachowego dwóch osób. Wszystko jest w jednym opracowaniu na Lichess, a strona i widget czytają je na żywo.

- **Mecz**: wynik, ostatnie partie, wnioski z analizy. Wynik bez ruchów dopiszesz przyciskiem +1 albo ½.
- **Partie**: każda partia na szachownicy analitycznej: silnik na żywo z trzema liniami, własne warianty, znaki przy ruchach i wykres przewagi. Wynik, kolory i datę można poprawić, a partię usunąć.
- **Nagraj**: szachownica do zapisywania partii granej na żywo. Partia trafia do opracowania jako nowy rozdział z informacją, kto grał białymi.
- **Trening**: pozycje sprzed własnych błędów na szachownicy 3D, z podpowiedzią, serią i mapą zadań. Bez WebGL działa szachownica płaska.
- **Statystyki**: dokładność, fazy gry, książka otwarć z ruchami mistrzów, mapa błędów na polach, największe zwroty.

Na iPhonie otwórz stronę w Safari, wybierz Udostępnij, a potem „Do ekranu początkowego”.

## Jak to jest zapisane

Partia z ruchami to rozdział opracowania z tagami `White`, `Black`, `Result` i `Date`. Wyniki bez ruchów, stan początkowy i dokładność policzona w telefonie stoją w komentarzu rozdziału „Wyniki bez zapisu ruchów”. Każdy wpis ma czas zmiany, więc przy dwóch urządzeniach wygrywa nowszy.

Kod nie zawiera linku do opracowania ani partii. Link, kopia partii i dostęp do Lichess są tylko w pamięci telefonu. Logowanie odbywa się na stronie Lichess (OAuth z PKCE), zakres `study:write`. Aplikacja zmienia tylko wskazane opracowanie, a rozdział usuwa tylko po stuknięciu „Usuń partię”.

## Pliki

`core.js` liczy oceny i czyta PGN, `board.js` to szachownica z płynnym ruchem, `analiza.js` to analiza partii i warianty, `data.js` trzyma dane i rozmawia z Lichess, `stats.js` liczy statystyki i otwarcia, `train.js` prowadzi trening, `arena.js` to jego scena 3D, `app.js` to ekrany.

## Licencje

- `sf19.js`, `sf19.wasm`: [Stockfish 19](https://stockfishchess.org) w wersji [stockfish.js 19.0.2](https://github.com/nmrugg/stockfish.js) (lite, single-threaded), GPL-3.0, tekst licencji w `LICENSE-stockfish.txt`, kod źródłowy pod podanym adresem.
- `stockfish.wasm`, `stockfish.wasm.js` (zapas dla starszych telefonów): [Stockfish](https://stockfishchess.org) w wersji [stockfish.js 10.0.2](https://github.com/niklasf/stockfish.js), GPL-3.0, tekst licencji w `LICENSE-stockfish.txt`, kod źródłowy pod podanym adresem.
- `chess.min.js`: [chess.js 0.10.3](https://github.com/jhlywa/chess.js), BSD-2-Clause.
- `three.min.js`: użyte części [three.js](https://github.com/mrdoob/three.js) r187, MIT, tekst licencji w `LICENSE-three.txt`.
- `openings.js`: nazwy z [lichess-org/chess-openings](https://github.com/lichess-org/chess-openings), CC0.
- `archivo.woff2`, `archivo-ext.woff2`: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1.
