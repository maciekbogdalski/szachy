# Szachy

Wynik, partie i statystyki meczu szachowego dwóch osób. Wszystko jest w jednym opracowaniu na Lichess, a strona i widget czytają je na żywo.

- **Mecz**: wynik, ostatnie partie, wnioski z analizy. Wynik bez ruchów dopiszesz przyciskiem +1 albo ½.
- **Partie**: każda partia z szachownicą, wykresem przewagi i strzałką najlepszego ruchu przy błędach. Wynik, kolory i datę można poprawić, a partię usunąć.
- **Nagraj**: szachownica do zapisywania partii granej na żywo. Partia trafia do opracowania jako nowy rozdział z informacją, kto grał białymi.
- **Trening**: zadania z własnych błędów.
- **Statystyki**: dokładność, fazy gry, błędy figurami, debiuty.

Na iPhonie otwórz stronę w Safari, wybierz Udostępnij, a potem „Do ekranu początkowego”.

## Jak to jest zapisane

Partia z ruchami to rozdział opracowania z tagami `White`, `Black`, `Result` i `Date`. Wyniki bez ruchów, stan początkowy i dokładność policzona w telefonie stoją w komentarzu rozdziału „Wyniki bez zapisu ruchów”. Każdy wpis ma czas zmiany, więc przy dwóch urządzeniach wygrywa nowszy.

Kod nie zawiera linku do opracowania ani partii. Link, kopia partii i dostęp do Lichess są tylko w pamięci telefonu. Logowanie odbywa się na stronie Lichess (OAuth z PKCE), zakres `study:write`. Aplikacja zmienia tylko wskazane opracowanie, a rozdział usuwa tylko po stuknięciu „Usuń partię”.

## Pliki

`core.js` rysuje szachownicę, liczy oceny i czyta PGN, `data.js` trzyma dane i rozmawia z Lichess, `app.js` to ekrany.

## Licencje

- `stockfish.wasm`, `stockfish.wasm.js`: [Stockfish](https://stockfishchess.org) w wersji [stockfish.js 10.0.2](https://github.com/niklasf/stockfish.js), GPL-3.0, tekst licencji w `LICENSE-stockfish.txt`, kod źródłowy pod podanym adresem.
- `chess.min.js`: [chess.js 0.10.3](https://github.com/jhlywa/chess.js), BSD-2-Clause.
- `archivo.woff2`, `archivo-ext.woff2`: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1.
