# Szachy

Wynik i statystyki meczu szachowego dwóch osób. Partie są w opracowaniu na Lichess, a strona czyta je na żywo.

- **Mecz**: wynik, ostatnie partie, wnioski z analizy.
- **Partie**: każda partia z szachownicą, wykresem przewagi i strzałką najlepszego ruchu przy błędach.
- **Nagraj**: szachownica do zapisywania partii granej na żywo. Zapis trafia do opracowania jako nowy rozdział.
- **Trening**: zadania z własnych błędów.
- **Statystyki**: dokładność, fazy gry, błędy figurami, debiuty.

Na iPhonie otwórz stronę w Safari, wybierz Udostępnij, a potem „Do ekranu początkowego”.

Kod nie zawiera linku do opracowania ani partii. Link, zapisane partie i dostęp do Lichess są tylko w pamięci telefonu. Logowanie odbywa się na stronie Lichess (OAuth z PKCE), zakres `study:write`. Aplikacja tylko dodaje rozdziały do wskazanego opracowania.

## Licencje

- `stockfish.wasm`, `stockfish.wasm.js`: [Stockfish](https://stockfishchess.org) w wersji [stockfish.js 10.0.2](https://github.com/niklasf/stockfish.js), GPL-3.0, tekst licencji w `LICENSE-stockfish.txt`, kod źródłowy pod podanym adresem.
- `chess.min.js`: [chess.js 0.10.3](https://github.com/jhlywa/chess.js), BSD-2-Clause.
