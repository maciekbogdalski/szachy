"use strict";
// KURS DEBIUTÓW. Każda lekcja to linie w zapisie PGN z komentarzem nauczyciela w klamrach.
// [%cal Ge2e4] strzałki (G plan, R groźba, B pomysł, Y ruch), [%csl Rf7] pola, [%ask pytanie] tu uczeń sam szuka ruchu,
// [%boom napis] efekt po pułapce, | dzieli komentarz na kolejne kroki w tej samej pozycji.
// who: czyje ruchy są wzorem do nauki (w białe, b czarne, wb obie strony grają dobrze). Linie sprawdzone silnikiem.
const KURSY = [
{ id: "wloska", name: "Partia włoska", sub: "i obrona dwóch skoczków", tone: "#3f8063", key: "1.e4 e5 2.Nf3 Nc6 3.Bc4",
  pitch: "Goniec na c4 i atak na f7. Debiut, który gracie najczęściej: Paola białymi, Maciek czarnymi.",
  lessons: [
  { t: "Idea partii włoskiej", k: "idea", who: "wb", sum: ["Goniec na c4 celuje w f7, najsłabsze pole czarnych.", "Plan białych: roszada, potem c3 i d4.", "Rozwijaj figury z groźbą, wtedy przeciwnik traci czas na obronę."],
    pgn: `1.e4 {Zaczynamy od pionka królewskiego. Pionek na e4 zajmuje środek i otwiera drogę gońcowi oraz hetmanowi. [%cal Ge4d5,Ge4f5,Bf1c4]}
      e5 {Czarne odpowiadają tym samym. Oba pionki blokują się nawzajem i zaczyna się walka o środek. [%csl Ge4,Re5]}
      2.Nf3 {Skoczek rozwija się i od razu atakuje pionka e5. Rozwój z groźbą to najlepszy rodzaj rozwoju. [%cal Rf3e5]}
      Nc6 {Czarne bronią pionka skoczkiem, który przy okazji też patrzy na środek. [%cal Gc6e5,Gc6d4]}
      3.Bc4 {To jest partia włoska. Goniec celuje w pole f7, najsłabszy punkt czarnych na początku partii, bo broni go tylko król. [%cal Rc4f7] [%csl Rf7] | To jeden z najstarszych debiutów w szachach: Gioachino Greco analizował go już na początku XVII wieku. Po latach przerwy wrócił na sam szczyt, dziś grają go Carlsen i Caruana. [%csl Gc4] | Plan białych jest prosty: szybka roszada, potem pionki c3 i d4, żeby zbudować szeroki środek. [%cal Gc2c3,Gd2d4,Ge1g1] | Na najwyższym poziomie częściej gra się spokojniej, pionkiem d3: białe nie ryzykują i manewrują figurami, czekając na moment na d4.}
      Bc5 {Czarne grają lustrzanie. Ich goniec celuje w f2. To Giuoco Piano, po włosku cicha gra. [%cal Rc5f2] [%csl Rf2]}
      4.c3 {Pionek c3 przygotowuje d4. Gdy pionek stanie na d4, goniec c5 trafi na ścianę. [%cal Gd2d4,Yc3d4]}
      Nf6 {Czarne rozwijają drugiego skoczka i atakują pionka e4. [%cal Rf6e4]}
      5.d4 {Uderzenie w środek. Po wymianie na d4 białe odbiją pionkiem c i będą miały dwa pionki obok siebie, na e4 i d4. [%cal Gc3d4,Gd4e5] | Tak wygląda cała idea: najpierw figury, potem pionki w środek, a król szybko schowany roszadą.}` },
  { t: "Giuoco Piano: linia główna", k: "linia", who: "wb", sum: ["Gdy białe mają c3 i d4, czarne muszą uderzyć d5.", "Szach gońcem z b4 to sposób na wymianę figur i luz.", "Izolowany pionek d4: siła w środku gry, słabość w końcówce."],
    pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.c3 Nf6 5.d4 {Białe atakują środek. Czarne nie mogą tego zignorować.}
      exd4 {Czarne biją, bo pionek e5 i tak by zginął.}
      6.cxd4 {Białe mają teraz piękny środek: pionki e4 i d4. [%csl Ge4,Gd4]}
      Bb4+ {Szach z tempem. Goniec ucieka i przy okazji zmusza białe do zasłony. [%cal Rb4e1] | Zasłona skoczkiem z c3 prowadzi do ataku Møllera, pełnego poświęceń i ostrych wariantów. Zasłona gońcem jest spokojniejsza i to ją tu pokazujemy.}
      7.Bd2 {Najprostsza zasłona: goniec za gońca.}
      Bxd2+ 8.Nbxd2 {Białe rozwinęły skoczka z biciem. Teraz pora na najważniejszy ruch czarnych.}
      d5! {Kluczowy ruch! Czarne uderzają w środek, zanim białe pchną e5. Bez tego ruchu czarne zostałyby zgniecione. [%ask Czarne muszą zaatakować środek. Jak?] [%cal Gd5e4,Gd5c4] | To zasada, którą warto zapamiętać na całe życie: gdy przeciwnik buduje środek pionkami obok siebie, uderz w niego pionkiem, zanim zdąży pójść dalej.}
      9.exd5 Nxd5 {Skoczek staje na mocnym polu w samym środku. [%csl Gd5]}
      10.Qb3 {Hetman atakuje skoczka d5 i pionka b7. [%cal Rb3d5,Rb3b7]}
      Nce7 {Czarne bronią d5 drugim skoczkiem. [%cal Ge7d5]}
      11.O-O O-O {Obie strony chowają króle.}
      12.Rfe1 c6 {Pozycja jest równa. Białe mają pionka d4 bez sąsiadów, czyli izolowanego. Daje on miejsce figurom, ale w końcówce bywa słaby. [%csl Yd4] | Plany są jasne. Białe grają na atak: skoczek na e5, wieża na linii e, czasem pchnięcie d5. Czarne blokują pole d5 i wymieniają figury, bo im mniej figur, tym słabszy staje się samotny pionek. [%cal Gf3e5,Ge1e8,Gd5d4]}` },
  { t: "Gambit Evansa", k: "gambit", who: "wb", sum: ["Gambit: pionek za czas i środek.", "Białe grają b4, c3 i d4 z tempem.", "Najprostsza obrona: oddać pionka z powrotem i wymienić hetmany."],
    pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.b4!? {Gambit Evansa. Białe oddają pionka, żeby zyskać czas: zaraz pójdą c3 i d4 z tempem na gońcu. [%cal Gb4c5,Gc2c3,Gd2d4] | Wymyślił go kapitan William Evans około 1827 roku. Był ulubioną bronią Morphy'ego, a w 1995 roku Kasparow pokonał nim Ananda, co na nowo rozbudziło zainteresowanie tym gambitem.}
      Bxb4 {Czarne przyjmują. Inaczej goniec i tak musiałby się cofnąć.}
      5.c3 {Pionek atakuje gońca i przygotowuje d4. Każdy ruch białych coś robi. [%cal Rc3b4,Gd2d4]}
      Ba5 {Najlepszy odwrót: goniec wiąże pionka c3 z królem. [%cal Ra5e1] [%csl Yc3]}
      6.d4 {Białe idą w środek. Czarne mają pionka więcej, ale białe mają środek i szybszy rozwój.}
      d6 {Czarne trzymają pionka e5.}
      7.O-O {Białe chowają króla i szykują otwarcie linii. [%cal Gf1e1]}
      Bb6 {Goniec ucieka spod ataku pionków i patrzy na d4. [%cal Gb6d4]}
      8.dxe5 dxe5 9.Qxd8+ Nxd8 10.Nxe5 {Białe odzyskały pionka.}
      Be6 {Obrona Laskera: czarne oddały pionka z powrotem, wymieniły hetmany i są bezpieczne. | Lekcja na każdy gambit: nie trzymaj się pionka za wszelką cenę. Oddanie go we właściwej chwili gasi atak.}` },
  { t: "Dwa skoczki: obrona Polerio", k: "linia", who: "wb", sum: ["Na 4.Ng5 grajcie 4...d5!", "Po 5.exd5 grajcie 5...Na5!, nie bijcie skoczkiem.", "Pionek mniej, ale figury czarnych są szybsze."],
    pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 {Obrona dwóch skoczków. Czarne zamiast gońca rozwijają skoczka i atakują pionka e4. [%cal Rf6e4]}
      4.Ng5 {Najostrzejsza odpowiedź: skoczek i goniec razem atakują f7. Grozi bicie na f7 z widełkami na hetmana i wieżę. [%cal Rg5f7,Rc4f7] [%csl Rf7] | Tarrasch nazwał ten ruch partackim, bo łamie zasadę, żeby nie ruszać tą samą figurą dwa razy w debiucie. Praktyka przyznała jednak rację białym: atak na f7 praktycznie wymusza zdobycie pionka.}
      d5! {Jedyna dobra obrona. Pionek zasłania gońca i od razu go atakuje. [%ask Jak czarne odcinają gońca od f7?] [%cal Gd5c4]}
      5.exd5 {Białe biją i teraz przychodzi najważniejsza decyzja w całym debiucie.}
      Na5! {Nie bij pionka! Skoczek atakuje gońca i odcina go od f7. To obrona Polerio. [%ask Czarne nie biją na d5. Co grają?] [%cal Ra5c4]}
      6.Bb5+ {Goniec ucieka z szachem.}
      c6 {Czarne zasłaniają i od razu atakują gońca pionkiem.}
      7.dxc6 bxc6 {Czarne są pionka do tyłu, ale mają szybki rozwój i otwarte linie.}
      8.Be2 h6 {Przeganiamy skoczka z g5. [%cal Rh6g5]}
      9.Nf3 e4 {Z tempem: pionek atakuje skoczka. [%cal Re4f3]}
      10.Ne5 Bd6 {To linia główna całej obrony dwóch skoczków. Czarne mają inicjatywę za pionka: figury idą do przodu, a białe muszą się bronić. [%cal Gd6e5,Gd8c7] | Spójrz na bilans. Białe mają zdrowego pionka więcej, ale skoczek na a5 czarnych i ich szybkie figury dają realną rekompensatę. Czarne zwykle grają hetmanem na c7 albo d4 i roszadę, a pionek e4 ściska pozycję białych.}` },
  { t: "Spokojne 4.d3", k: "linia", who: "wb", sum: ["4.d3 to spokojna gra: białe bronią e4 i budują pozycję powoli.", "Ważne manewry: goniec na b3, skoczek z d2 przez f1 na g3.", "Czarne cofają gońca na a7, żeby pchnięcie d4 nie przyszło z tempem."],
    lines: [{ who: "wb", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 {Spokojna odpowiedź na dwa skoczki: białe bronią pionka e4 pionkiem i nie spieszą się z atakiem. Tak grała Paola w Waszych partiach. [%cal Gd3e4]}
      Bc5 {Czarne stawiają gońca aktywnie, na przekątnej do f2. [%cal Rc5f2]}
      5.c3 {Pionek przygotowuje d4 i daje gońcowi miejsce na b3. [%cal Gd3d4,Gc4b3]}
      d6 6.O-O O-O 7.Re1 {Wieża broni e4 i czeka na otwarcie linii e. [%cal Ge1e4]}
      a6 {Czarne robią gońcowi miejsce na a7. Gdy białe pchną d4, goniec nie straci czasu. [%cal Gc5a7]}
      8.Bb3 Ba7 {Oba gońce chowają się w bezpieczne miejsca, ale dalej celują w f7 i f2. [%cal Gb3f7,Ga7f2]}
      9.h3 {Pole g4 zamknięte przed gońcem i skoczkiem czarnych. [%csl Gg4]}
      h6 10.Nbd2 Re8 11.Nf1 {Klasyczny manewr w tej strukturze: skoczek idzie przez f1 na g3, bliżej czarnego króla. [%cal Gd2f1,Gf1g3]}
      Be6 12.Ng3 {Rozwój zakończony. Białe szykują d4 albo atak skoczkiem na f5, czarne odpowiadają pchnięciem d5. Pozycja jest równa i spokojna. [%cal Gg3f5,Gd6d5]}` },
    { who: "wb", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.d3 Be7 {Solidniej: goniec zostaje bliżej własnego króla. Tak grał Maciek. Bezpieczne, choć trochę bierne.}
      5.O-O O-O 6.Re1 d6 7.c3 {Białe przygotowują d4. [%cal Gd3d4]}
      Na5! {Czarne przeganiają najgroźniejszą figurę białych, gońca z c4. [%ask Czarne mają mało miejsca. Która figura białych przeszkadza najbardziej?] [%cal Ra5c4]}
      8.Bb5 a6 9.Ba4 b5 10.Bc2 c5 {Czarne zdobyły miejsce na skrzydle hetmańskim, jak w partii hiszpańskiej. Pozycja jest równa. [%cal Gb5b4,Gc5c4]}` }] },
  { t: "Atak Fegatello", k: "pulapka", who: "w", sum: ["Po 5...Nxd5 skoczek na f7 rozbija pozycję czarnych.", "Król czarnych zostaje w środku, a białe otwierają linie.", "Czarne unikają tego ruchem 5...Na5."],
    pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 d5 5.exd5 Nxd5? {Naturalne bicie, ale błąd. Skoczek na d5 odsłonił f7 i sam jest słabo broniony. [%csl Rf7,Rd5]}
      6.Nxf7! {Atak Fegatello, po włosku smażona wątróbka. To jedna z najstarszych zapisanych pułapek: znamy partię Polerio z Domenico, rozegraną w Rzymie około 1610 roku. Białe oddają skoczka, żeby wyciągnąć czarnego króla na środek. Skoczek atakuje hetmana i wieżę. [%cal Rf7d8,Rf7h8] | Silnik woli nawet spokojne 6.d4, ale poświęcenie na f7 jest prostsze do grania i bardzo groźne.}
      Kxf7 7.Qf3+ {Szach i atak na skoczka d5. [%ask Król wyszedł na f7. Jak białe ciągną atak?] [%cal Rf3d5]}
      Ke6 {Król musi bronić skoczka d5, więc idzie na środek planszy. [%csl Re6]}
      8.Nc3 {Kolejna figura atakuje d5. Skoczek nie może uciec, bo za nim stoi król. [%cal Rc3d5,Rc4d5,Rf3d5]}
      Nb4 {Czarne bronią d5 drugim skoczkiem.}
      9.O-O c6 10.d4 {Białe otwierają linie na króla. Czarne mają figurę więcej, ale ich król stoi w środku pod ostrzałem. W praktyce białe wygrywają tu bardzo często. [%cal Gd4e5,Gf1e1] | Od strony czarnych zapamiętaj: po 5.exd5 grajcie 5...Na5 i do tego w ogóle nie dojdzie.}` },
  { t: "Kontratak Traxlera", k: "gambit", who: "wb", sum: ["Na 4...Bc5 białe biją 5.Bxf7+!", "Bicie skoczkiem daje czarnym atak na f2.", "Czarne tracą roszadę, białe mają pionka więcej."],
    pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nf6 4.Ng5 Bc5?! {Kontratak Traxlera. Czarne ignorują atak na f7 i same celują w f2. Silnik go nie lubi, ale w praktyce to dzika i groźna broń. [%cal Rc5f2] [%csl Rf2,Rf7] | Zagrał to po raz pierwszy czeski ksiądz i kompozytor zadań szachowych Karel Traxler, w 1890 roku. W Stanach ten wariant nazywa się Wilkes-Barre, od miasta w Pensylwanii.}
      5.Bxf7+! {Najbezpieczniej dla białych: bicie gońcem, z szachem. Bicie skoczkiem silnik ocenia nawet wyżej, ale czarne odpowiadają poświęceniem gońca na f2 i zaczyna się dżungla, w której łatwo zginąć. [%ask Białe biją na f7. Czym najbezpieczniej?] [%alt Nxf7 Silnik to lubi, ale po poświęceniu na f2 łatwo zginąć. W lekcji gramy pewniej.] [%cal Bg5f7]}
      Ke7 {Król musi zejść. Czarne tracą roszadę.}
      6.Bd5 {Goniec wraca do środka i może zbić skoczka c6. Białe mają pionka więcej i spokojniejszą grę. [%cal Gd5c6]}
      Rf8 {Czarne używają otwartej linii f. [%cal Gf8f2]}
      7.O-O d6 {Czarne mają aktywne figury za pionka, ale białe stoją lepiej. | Pułapka po drugiej stronie: gdy białe biją skoczkiem na f7, czarne odpowiadają biciem na f2 z szachem i atak przechodzi na białego króla. Dlatego gońcem!}` },
  { t: "Pułapka Blackburne'a", k: "pulapka", who: "b", sum: ["Ruch 3...Nd4 to przynęta, nie przeoczenie.", "Na 4.Nxe5 czarne grają 4...Qg5!", "Bezpiecznie dla białych: 4.Nxd4 albo roszada."],
    lines: [
    { who: "b", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4?! {Wygląda jak przeoczenie: pionek e5 stoi bez obrony. To przynęta. [%csl Ye5] | Nazwa to żart. Według legendy angielski mistrz Joseph Blackburne wygrywał tą pułapką po szylingu od amatorów, choć nie ma zapisu, żeby kiedykolwiek ją zagrał. Graham Burgess nazywa ją pułapką „o mój Boże”, bo czarne mają udawać, że przeoczyły pionka.}
      4.Nxe5? {Białe łapią pionka. Ale skoczek zostawił g2 i sam stoi na widoku.}
      Qg5! {Hetman atakuje skoczka e5 i pionka g2 naraz. [%ask Czarne mają podwójny atak. Jaki?] [%cal Rg5e5,Rg5g2]}
      5.Nxf7?? {Widełki na hetmana i wieżę. Białe myślą, że wygrywają.}
      Qxg2 {Hetman bije i atakuje wieżę. [%cal Rg2h1]}
      6.Rf1 Qxe4+ {Szach, a goniec musi się zasłonić.}
      7.Be2 Nf3# {Mat zduszony! Król jest zamknięty przez własne figury. [%boom Mat zduszony]}` },
    { who: "w", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 Nd4 4.Nxd4! {Prawidłowo: białe wymieniają skoczka i nie dają się złapać. [%ask Jak białe nie wpadają w pułapkę?]}
      exd4 5.O-O {Białe są lepiej rozwinięte, a czarne straciły czas na skoczka. [%cal Gf1e1,Gc2c3]}` }] },
  { t: "Mat Legala", k: "pulapka", who: "w", sum: ["Związanie skoczka z hetmanem bywa pozorne.", "Mat Legala: goniec na f7 i dwa skoczki.", "Zawsze sprawdź, co się stanie, gdy związana figura jednak ruszy."],
    lines: [
    { who: "w", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 {Czarne grają solidnie, ale biernie.}
      4.Nc3 Bg4?! {Goniec wiąże skoczka f3 z hetmanem. Tyle że to związanie jest pozorne. [%cal Rg4d1]}
      5.h3 {Pytanie do gońca: zostaje czy odchodzi?}
      Bh5? {Czarne trzymają związanie. Teraz zaczyna się pułapka.}
      6.Nxe5! {Skoczek ucieka i zostawia hetmana pod biciem! [%ask Białe ignorują związanie. Jak?] [%cal Re5f7,Rh5d1]}
      Bxd1?? {Czarne biorą hetmana i przegrywają.}
      7.Bxf7+ Ke7 8.Nd5# {Mat Legala: goniec i dwa skoczki matują króla. [%boom Mat Legala] | To czysty mat: każde pole wokół króla jest zablokowane dokładnie jeden raz. Nazwa pochodzi od pana de Légal, osiemnastowiecznego mistrza z paryskiej kawiarni Régence i nauczyciela Philidora.}` },
    { who: "w", pgn: `1.e4 e5 2.Nf3 Nc6 3.Bc4 d6 4.Nc3 Bg4 5.h3 Bh5 6.Nxe5! dxe5 {Lepiej dla czarnych: nie brać hetmana. Ale i tak tracą.}
      7.Qxh5 {Białe odzyskały figurę i są pionka do przodu z lepszą pozycją. [%cal Rh5f7]}` }] }] },

{ id: "sycylijska", name: "Obrona sycylijska", sub: "otwarty wariant po 2...Nc6", tone: "#2f6b8a", key: "1.e4 c5",
  pitch: "Najpopularniejsza obrona świata. Tak gra Paola czarnymi, a Maciek odpowiada otwartym wariantem.",
  lessons: [
  { t: "Idea sycylijskiej", k: "idea", who: "wb", sum: ["Sycylijska to walka o d4 z boku.", "Białe: miejsce i atak na króla.", "Czarne: linia c i kontratak na skrzydle hetmańskim."],
    pgn: `1.e4 c5 {Obrona sycylijska. Czarne nie stają symetrycznie, tylko walczą o pole d4 pionkiem z boku. Od pierwszego ruchu partia jest nierówna. [%cal Rc5d4] [%csl Yd4] | To najpopularniejsza odpowiedź na 1.e4 na każdym poziomie. Fischer i Kasparow grali ją przez całe kariery, bo czarne od razu walczą o zwycięstwo, a nie tylko o wyrównanie.}
      2.Nf3 {Skoczek przygotowuje d4. [%cal Gd2d4]}
      Nc6 {Czarne też pilnują d4. Tak gra Paola. [%cal Rc6d4]}
      3.d4 {Białe otwierają grę, nawet za cenę wymiany pionka centralnego na boczny.}
      cxd4 4.Nxd4 {Otwarta sycylijska. [%csl Gd4] | Bilans: białe mają więcej miejsca i szybszy rozwój. Czarne mają o jednego pionka centralnego więcej i półotwartą linię c. [%cal Gc8c2] | Typowe plany: białe atakują na skrzydle królewskim, czarne kontratakują na hetmańskim, wieżą po linii c i pionkami a i b. [%cal Gf2f4,Gg2g4,Ga7a5,Gb7b5]}` },
  { t: "Wariant Swiesznikowa", k: "linia", who: "wb", sum: ["Po 5...e5 skoczek idzie 6.Ndb5, nie wymienia się na c6.", "Pole d5 to serce wariantu.", "Plan czarnych: pchnięcie f5. Plan białych: skoczek na d5."],
    pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 {Czarne atakują e4 i zmuszają białe do obrony.}
      5.Nc3 e5! {Wariant Swiesznikowa. Pionek przegania skoczka z d4, ale zostawia dziurę na d5. [%cal Re5d4] [%csl Rd5] | Przez dziesięciolecia uważano, że taka dziura to wada nie do przyjęcia. Jewgienij Swiesznikow pokazał, że aktywne figury czarnych to rekompensują. W meczu o mistrzostwo świata w 2018 roku grał tak Magnus Carlsen. | Wymiana na c6 pomogłaby czarnym, bo pionek b przeszedłby bliżej środka. Dlatego skoczek idzie do przodu.}
      6.Ndb5 {Skoczek grozi wskoczeniem na d6 z szachem. [%cal Rb5d6]}
      d6 {Czarne zamykają pole d6.}
      7.Bg5 {Goniec atakuje skoczka f6, który pilnuje d5. Białe walczą o dziurę. [%cal Rg5f6,Gc3d5] [%csl Yd5]}
      a6 8.Na3 {Skoczek musiał cofnąć się na brzeg planszy.}
      b5 {Czarne zdobywają miejsce i nie pozwalają skoczkowi wrócić przez c4. [%cal Rb5c4]}
      9.Nd5 {Skoczek zajmuje wymarzone pole. [%csl Gd5]}
      Be7 10.Bxf6 Bxf6 11.c3 {Białe przeprowadzą skoczka a3 przez c2 z powrotem do gry. [%cal Ga3c2,Gc2e3]}
      O-O 12.Nc2 Bg5 {Czarne mają aktywnego gońca i plan f5, białe mają skoczka na d5. Pozycja jest równa i bogata w plany. [%cal Gf7f5]}` },
  { t: "Przyspieszony smok", k: "linia", who: "wb", sum: ["Czarne trzymają ruch d5 w zapasie.", "Białe pilnują d5 gońcem z c4.", "Przeciw 7.f3 i 8.Qd2 czarne grają ...d5!"],
    lines: [
    { who: "wb", pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 {Przyspieszony smok. Goniec stanie na g7 i będzie strzelał po długiej przekątnej. [%cal Gf8g7,Gg7a1] | Nazwa wzięła się stąd, że czarne nie tracą czasu na d6. Dzięki temu pchnięcie d5 zajmie im jeden ruch, a nie dwa. To główna różnica w porównaniu ze zwykłym smokiem.}
      5.Nc3 Bg7 6.Be3 Nf6 7.Bc4 {Goniec celuje w f7 i, co ważne, pilnuje pola d5. [%cal Gc4f7,Gc4d5]}
      O-O 8.Bb3 {Goniec cofa się zawczasu, żeby czarne nie miały sztuczek z biciem na e4. [%cal Rf6e4]}
      d6 {Czarne wracają do zwykłego smoka. Białe zwykle grają f3, Qd2 i długą roszadę, a czarne kontratakują na skrzydle hetmańskim.}` },
    { who: "b", pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.Nc3 Bg7 6.Be3 Nf6 7.f3 O-O 8.Qd2?! {Białe grają jak przeciw zwykłemu smokowi. Ale tutaj czarne mają ruch w zapasie.}
      d5! {Uderzenie w środek w jednym ruchu. Właśnie dlatego czarne nie grały wcześniej d6. Pozycja od razu się wyrównuje. [%ask Czarne nie grały d6. Co mogą teraz?] [%cal Gd5e4]}` }] },
  { t: "Smok po 4...Nf6", k: "linia", who: "w", sum: ["Po 4...Nf6 5.Nc3 g6 białe biją 6.Nxc6!", "Po bxc6 pchnięcie e5 przegania skoczka.", "Czarne zostają ze słabymi pionkami i bez dobrego pola dla skoczka."],
    lines: [{ who: "w", pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6?! {Tak gra Paola: smok, ale z kolejnością ruchów, która daje białym szansę. Skoczek c6 nie ma obrony pionkiem d. [%csl Yc6]}
      6.Nxc6! {Wymiana w dobrym momencie. Czarne muszą bić pionkiem i psuć sobie strukturę. [%ask Białe mogą od razu ukarać ruch g6. Jak?] [%cal Gd4c6]}
      bxc6 7.e5! {Pchnięcie z tempem. Skoczek f6 nie ma dobrego pola, bo d5 pilnuje skoczek c3. [%ask Skoczek f6 nie ma gdzie uciec. Jak to wykorzystać?] [%cal Re5f6,Gc3d5]}
      Ng8 {Skoczek wraca do domu. Czarne straciły dwa tempa.}
      8.Qf3! {Hetman atakuje pionka c6 i pole f7, a czarne są dużo słabiej rozwinięte. Białe mają wyraźną przewagę. [%cal Rf3c6,Rf3f7]}` },
    { who: "w", pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 Nf6 5.Nc3 g6 6.Nxc6 bxc6 7.e5 Nh5 {Skoczek ucieka na brzeg planszy, gdzie stoi niezgrabnie. [%csl Rh5]}
      8.Bc4 {Goniec celuje w f7 i szybko przygotowuje roszadę. Białe zagrożą też g4 i złapaniem skoczka. [%cal Gc4f7,Gg2g4]}` }] },
  { t: "Wiązanie Maroczyego", k: "linia", who: "wb", sum: ["5.c4 zamyka pole d5.", "Czarne wymieniają figury, żeby mieć więcej miejsca.", "Cel czarnych: pionek c4 i przełamanie b5."],
    pgn: `1.e4 c5 2.Nf3 Nc6 3.d4 cxd4 4.Nxd4 g6 5.c4! {Wiązanie Maroczyego. Pionki c4 i e4 trzymają pole d5 jak w imadle. To najgroźniejsza odpowiedź na smoka. [%cal Gc4d5,Ge4d5] [%csl Rd5] | Nazwa pochodzi od węgierskiego arcymistrza Gézy Maróczyego, który tak grał już w 1904 roku. Białe zyskują przestrzeń, a czarne muszą cierpliwie szukać przełamania pionkiem b5 albo d5.}
      Nf6 6.Nc3 d6 7.Be2 Nxd4 {Czarne wymieniają skoczki, bo mają mało miejsca. Mniej figur to mniej ciasnoty.}
      8.Qxd4 Bg7 9.Be3 O-O 10.Qd2 Be6 {Goniec atakuje pionka c4, najsłabsze ogniwo wiązania. [%cal Re6c4]}
      11.Rc1 Qa5 12.f3 Rfc8 {Czarne naciskają na c4 hetmanem i wieżą. Białe mają więcej miejsca, czarne czekają na przełamanie pionkiem b. [%cal Ra5c3,Rc8c4,Gb7b5]}` },
  { t: "Gambit Smitha-Morry", k: "pulapka", who: "b", sum: ["Gambit Smitha-Morry: pionek za rozwój.", "Pułapka syberyjska: Ng4, Nd4 i mat na h2.", "Białe: najpierw 9.Nb5, dopiero potem h3."],
    lines: [
    { who: "b", pgn: `1.e4 c5 2.d4 cxd4 3.c3 {Gambit Smitha-Morry: białe oddają pionka za szybki rozwój. [%cal Gb1c3,Gf1c4] | Nazwa łączy Francuza Pierre'a Morrę i Kena Smitha z Dallas, którzy popularyzowali go w połowie XX wieku. Na poziomie klubowym to groźna broń, bo czarne muszą znać konkretne linie obrony.}
      dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 Qc7 7.O-O Nf6 8.Qe2 {Białe szykują pchnięcie e5. Teraz czarne zastawiają pułapkę syberyjską.}
      Ng4 {Skoczek i hetman razem celują w h2. [%cal Gg4h2,Gc7h2]}
      9.h3?? {Naturalny ruch, który przegrywa.}
      Nd4! {Skoczek atakuje hetmana e2 i skoczka f3, który broni h2. [%ask Czarne mają ruch wygrywający. Jaki?] [%cal Rd4e2,Rd4f3,Rc7h2]}
      10.Nxd4 Qh2# {Białe zbiły skoczka i odsłoniły h2. Mat! [%boom Pułapka syberyjska]}` },
    { who: "w", pgn: `1.e4 c5 2.d4 cxd4 3.c3 dxc3 4.Nxc3 Nc6 5.Nf3 e6 6.Bc4 Qc7 7.O-O Nf6 8.Qe2 Ng4 9.Nb5! {Prawidłowo: skoczek przegania hetmana z przekątnej na h2. [%ask Jak białe rozbrajają pułapkę?] [%alt Rd1 Też dobrze, silnik nawet to woli. W lekcji pokazujemy przegonienie hetmana.] [%cal Rb5c7]}
      Qb8 10.h3 {Teraz h3 jest bezpieczne, bo hetman czarnych już nie celuje w h2.}
      h5 {Pozycja jest ostra i mniej więcej równa.}` }] }] },

{ id: "hetmanski", name: "Gambit hetmański", sub: "przyjęty, odrzucony i Albin", tone: "#7a5a2e", key: "1.d4 d5 2.c4",
  pitch: "Klasyka 1.d4. Pionek oddany tylko na chwilę, za to pułapek tu nie brakuje.",
  lessons: [
  { t: "Idea gambitu hetmańskiego", k: "idea", who: "wb", sum: ["2.c4 atakuje środek z boku.", "Czarne mają trzy odpowiedzi: zbić, e6 albo c6.", "Pionek c4 prawie zawsze wraca do białych."],
    pgn: `1.d4 {Pionek hetmański. Białe zajmują środek, a pionek na d4 od razu ma obronę hetmana. [%cal Gd1d4]}
      d5 {Czarne odpowiadają symetrycznie.}
      2.c4 {Gambit hetmański. To nie prawdziwy gambit: gdy czarne zbiją, białe zwykle odzyskają pionka. Chodzi o odciągnięcie pionka d5 od środka. [%cal Rc4d5] [%csl Yd5] | Pierwsze wzmianki o tym debiucie pochodzą z rękopisu z Getyngi z końca XV wieku. W meczu o mistrzostwo świata Alechin z Capablanką w 1927 roku grano go niemal w każdej partii. | Czarne mają trzy klasyczne odpowiedzi: zbić, bronić pionkiem e albo pionkiem c. [%cal Gd5c4,Ge7e6,Gc7c6]}` },
  { t: "Gambit przyjęty", k: "linia", who: "wb", sum: ["Nie trzymaj pionka c4 na siłę.", "Białe odzyskują pionka gońcem z f1.", "Pułapka: b5? a4! i hetman na f3."],
    lines: [
    { who: "wb", pgn: `1.d4 d5 2.c4 dxc4 {Czarne biorą pionka.}
      3.Nf3 {Białe nie spieszą się z odbiciem. Najpierw rozwój. [%cal Gf3e5]}
      Nf6 4.e3 {Goniec f1 dostaje drogę do c4. [%cal Gf1c4]}
      e6 5.Bxc4 {Pionek odzyskany.}
      c5 {Czarne atakują środek z boku. [%cal Rc5d4]}
      6.O-O a6 {Klasyczna pozycja: białe mają trochę więcej miejsca, czarne wygodny rozwój.}` },
    { who: "w", pgn: `1.d4 d5 2.c4 dxc4 3.e3 b5? {Czarne próbują utrzymać pionka. To się nie uda.}
      4.a4! {Podważenie pionka b5. [%cal Ra4b5]}
      c6 5.axb5 cxb5 6.Qf3! {Hetman atakuje wieżę a8 po długiej przekątnej. [%ask Jak białe wygrywają materiał?] [%cal Rf3a8]}
      Nc6 7.Qxc6+ {Zasłona kosztuje skoczka, i to z szachem. [%boom Figura wygrana]}` }] },
  { t: "Obrona ortodoksyjna", k: "linia", who: "wb", sum: ["Obrona ortodoksyjna: solidność ponad wszystko.", "Największy kłopot czarnych to goniec c8.", "Manewr Nd5 i pchnięcie e5 dają czarnym luz."],
    pgn: `1.d4 d5 2.c4 e6 {Czarne trzymają środek pionkiem e. To jedna z najsolidniejszych obron w szachach. [%cal Ge6d5]}
      3.Nc3 Nf6 4.Bg5 {Goniec wiąże skoczka, który broni d5. [%cal Rg5f6,Rf6d5]}
      Be7 {Czarne rozwiązują związanie.}
      5.e3 O-O 6.Nf3 Nbd7 7.Rc1 {Wieża staje na półotwartej linii c. [%cal Gc1c8]}
      c6 8.Bd3 dxc4 9.Bxc4 Nd5! {Manewr Capablanki: skoczek wymienia figury i daje czarnym luz. Kubański mistrz świata grał tak w czasach, gdy obrona ortodoksyjna była podstawą szachów na najwyższym poziomie. [%ask Czarne mają mało miejsca. Jak je zdobyć?] [%cal Gd5c3]}
      10.Bxe7 Qxe7 11.O-O Nxc3 12.Rxc3 e5 {Czarne uwolniły gońca c8 i stoją dobrze. [%cal Gc8g4]}` },
  { t: "Pułapka słonia", k: "pulapka", who: "b", sum: ["Związanie Bg5 nie jest absolutne: za hetmanem nie stoi król.", "Pułapka: Nxd5! i szach Bb4+.", "Białe nie biją 6.Nxd5, tylko grają e3."],
    lines: [
    { who: "b", pgn: `1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Nbd7 {Skoczek zasłania hetmana. Wygląda, że pionek d5 słabnie. [%csl Yd5]}
      5.cxd5 exd5 6.Nxd5?? {Białe myślą, że skoczek f6 jest związany i nie może bić. To złudzenie: związanie z hetmanem nie jest absolutne. Najstarszy zapis tej pułapki to partia Mayet z Harrwitzem, Berlin 1848.}
      Nxd5! {Czarne oddają hetmana! [%ask Czarne biją mimo związania. Czym?]}
      7.Bxd8 Bb4+ {Szach, a jedyna zasłona to hetman. [%cal Rb4e1]}
      8.Qd2 Bxd2+ 9.Kxd2 Kxd8 {Czarne odzyskały hetmana i mają figurę więcej. [%boom Figura wygrana]}` },
    { who: "w", pgn: `1.d4 d5 2.c4 e6 3.Nc3 Nf6 4.Bg5 Nbd7 5.cxd5 exd5 6.e3 {Prawidłowo: białe spokojnie się rozwijają, a pionek d5 nigdzie nie ucieknie. [%ask Białe nie biją pionka d5. Co grają?]}
      c6 7.Bd3 {Wariant wymienny: białe zaplanują atak mniejszościowy pionkami a i b. [%cal Gb2b4,Gb4b5]}` }] },
  { t: "Kontrgambit Albina", k: "gambit", who: "b", sum: ["Albin: pionek za klin na d4.", "Na 4.e3? czarne grają Bb4+ i dxe3!", "Białe: 4.Nf3 i g3."],
    lines: [
    { who: "b", pgn: `1.d4 d5 2.c4 e5 {Kontrgambit Albina: czarne oddają pionka, żeby od razu zaatakować. [%cal Ge5d4]}
      3.dxe5 d4 {Pionek na d4 wbija klin w pozycję białych. [%csl Yd4]}
      4.e3? {Naturalne, ale błędne.}
      Bb4+ 5.Bd2 dxe3! {Czarne poświęcają gońca. [%ask Czarne mają poświęcenie. Jakie?]}
      6.Bxb4?? exf2+ {Król nie może bić, bo zginąłby hetman d1. [%cal Rd8d1]}
      7.Ke2 fxg1=N+! {Promocja na skoczka z szachem! Na hetmana białe odpowiedziałyby wymianą hetmanów. [%cal Rg1e2] | To jedna z nielicznych promocji na skoczka już w debiucie. Pułapkę opisał Serafino Dubois, a nazwę wzięła od Emanuela Laskera.}
      8.Rxg1 Bg4+ {Szach, a za królem stoi hetman. Białe go tracą. [%boom Pułapka Laskera] [%cal Rg4d1]}` },
    { who: "w", pgn: `1.d4 d5 2.c4 e5 3.dxe5 d4 4.Nf3! {Prawidłowo: rozwój bez osłabień. [%ask Białe nie grają e3. Co zamiast?]}
      Nc6 5.g3 {Goniec stanie na g2 i będzie naciskał na skrzydło hetmańskie. [%cal Gf1g2,Gg2b7]}
      Be6 6.Nbd2 Qd7 7.Bg2 {Białe zatrzymały pionka i spokojnie się rozwijają.}` }] }] },

{ id: "gambity", name: "Gambity i pułapki", sub: "na szybkie partie we dwoje", tone: "#8e3b2e", key: "1.e4 e5 2.f4",
  pitch: "Romantyczne gambity i pułapki, w które wpadają nawet mocni gracze. Każda z odpowiedzią, jak się nie dać.",
  lessons: [
  { t: "Gambit królewski", k: "gambit", who: "wb", sum: ["Gambit królewski otwiera linię f.", "Skoczek f3 broni przed szachem z h4.", "Czarne: 3...d5! i szybki rozwój."],
    pgn: `1.e4 e5 2.f4 {Gambit królewski, najstarszy i najbardziej romantyczny gambit. Białe oddają pionka f, żeby otworzyć linię f i zbudować środek. [%cal Gf4e5,Gf1f7] | W XIX wieku grano go bez przerwy. Gdy Spasski pokonał nim Fischera w 1960 roku, Fischer w odpowiedzi opublikował słynną analizę, w której ogłosił, że gambit jest obalony. Dziś wiadomo, że to przesada: to ryzykowny, ale grywalny debiut.}
      exf4 3.Nf3 {Skoczek nie pozwala na szach hetmanem z h4. [%cal Rd8h4]}
      d5! {Nowoczesna obrona: czarne oddają pionka z powrotem, ale szybko rozwijają figury. [%cal Gd5e4]}
      4.exd5 Nf6 5.Bb5+ c6 6.dxc6 bxc6 7.Bc4 Nd5 {Skoczek stoi pięknie w środku i broni pionka f4. Białe mają minimalnie więcej, ale gra jest ostra i otwarta dla obu stron. [%csl Gd5]}` },
  { t: "Gambit duński", k: "gambit", who: "wb", sum: ["Duński: dwa pionki za dwa gońce.", "Obrona: 5...d5! i wymiany.", "Gambity zwalcza się rozwojem, nie chciwością."],
    pgn: `1.e4 e5 2.d4 exd4 3.c3 {Gambit duński: białe oddają nawet dwa pionki za dwa gońce wymierzone w króla. [%cal Gc3d4]}
      dxc3 4.Bc4 cxb2 5.Bxb2 {Spójrz: goniec c4 celuje w f7, a goniec b2 w g7. Czarne mają dwa pionki więcej, ale białe mają rozwój. [%cal Rc4f7,Rb2g7]}
      d5! {Najprostsza obrona: czarne oddają pionka, żeby zamknąć jednego gońca i wymienić figury. [%ask Czarne oddają materiał, żeby zgasić atak. Jak?] [%alt Nf6 Też dobre, silnik nawet to woli, ale potem trzeba się długo i dokładnie bronić.]}
      6.Bxd5 Nf6 7.Bxf7+ Kxf7 8.Qxd8 Bb4+ {Szach, a zaraz czarne odzyskują hetmana.}
      9.Qd2 Bxd2+ 10.Nxd2 {Końcówka jest równa. Atak białych zniknął. | Lekcja: przeciw gambitom często najlepiej oddać część materiału w zamian za spokój.}` },
  { t: "Gambit Stafforda", k: "pulapka", who: "b", sum: ["Stafford to gambit pełen pułapek.", "Nie wiąż skoczka 6.Bg5?? — mat w dwa ruchy.", "Białe: 5.d3 i 6.Be2."],
    lines: [
    { who: "b", pgn: `1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6?! {Gambit Stafforda. Zamiast bronić pionka, czarne go oddają. Silnik go nie lubi, ale w szybkich partiach to kopalnia pułapek. | Nazwa pochodzi od Josepha Stafforda i jego partii korespondencyjnej z 1950 roku. Sławny zrobił się jednak dopiero niedawno, dzięki filmom Erica Rosena.}
      4.Nxc6 dxc6 {Czarne mają otwarte linie dla gońców i hetmana. [%cal Gc8g4,Gf8c5,Gd8d1]}
      5.d3 Bc5 {Goniec celuje w f2. [%cal Rc5f2]}
      6.Bg5?? {Białe wiążą skoczka z hetmanem. To błąd.}
      Nxe4! {Skoczek ucieka i zostawia hetmana! [%ask Czarne ignorują związanie. Jak?]}
      7.Bxd8 Bxf2+ 8.Ke2 Bg4# {Mat gońcami i skoczkiem, jak w macie Legala. [%boom Mat]}` },
    { who: "w", pgn: `1.e4 e5 2.Nf3 Nf6 3.Nxe5 Nc6 4.Nxc6 dxc6 5.d3 Bc5 6.Be2! {Prawidłowo: goniec zamyka pole g4 przed skoczkiem i gońcem czarnych. [%ask Białe muszą pilnować g4. Jak?] [%cal Ge2g4]}
      h5 {Czarne próbują dalej, ale białe są pionka do przodu i spokojnie się rozwijają.}` }] },
  { t: "Gambit Englunda", k: "pulapka", who: "b", sum: ["Englund: pionek za aktywnego hetmana.", "Bc3?? przegrywa: Bb4! i mat na c1.", "Białe: 6.Nc3!"],
    lines: [
    { who: "b", pgn: `1.d4 e5 {Gambit Englunda: czarne oddają pionka od razu.}
      2.dxe5 Nc6 3.Nf3 Qe7 {Hetman atakuje pionka e5. [%cal Re7e5]}
      4.Bf4 Qb4+ {Szach i atak na pionka b2. [%cal Rb4b2]}
      5.Bd2 Qxb2 6.Bc3?? {Białe chcą złapać hetmana.}
      Bb4! {Kontrzwiązanie! [%ask Czarne mają odpowiedź. Jaką?] [%cal Rb4c3]}
      7.Qd2 Bxc3 8.Qxc3 Qc1# {Mat na pierwszej linii. [%boom Mat]}` },
    { who: "w", pgn: `1.d4 e5 2.dxe5 Nc6 3.Nf3 Qe7 4.Bf4 Qb4+ 5.Bd2 Qxb2 6.Nc3! {Prawidłowo: skoczek broni i się rozwija. [%ask Jak białe bronią się przed pułapką?]}
      Bb4 7.Rb1 Qa3 8.Nd5 Ba5 9.Rb5 {Białe mają ogromną przewagę w rozwoju.}` }] },
  { t: "Pułapka Kieningera", k: "pulapka", who: "b", sum: ["Budapeszt: skoczek z g4 odzyskuje pionka e5.", "8.axb4?? daje mat Nd3.", "Pionek e2 związany hetmanem e7 nie może bić."],
    pgn: `1.d4 Nf6 2.c4 e5 {Gambit budapeszteński. [%cal Ge5d4]}
      3.dxe5 Ng4 {Skoczek atakuje pionka e5. [%cal Rg4e5]}
      4.Bf4 Nc6 5.Nf3 Bb4+ 6.Nbd2 Qe7 {Czarne szykują odbicie pionka i pułapkę.}
      7.a3 Ngxe5 {Czarne odzyskały pionka.}
      8.axb4?? {Białe biją gońca, bo wygląda na darmowego.}
      Nd3# {Mat zduszony! Skoczka nie można zbić, bo pionek e2 jest związany hetmanem. [%ask Czarne dają mata. Jak?] [%boom Mat zduszony]}` },
  { t: "Mat zduszony w Caro-Kann", k: "pulapka", who: "w", sum: ["Hetman na e2 wiąże pionka e7.", "Ngf6?? pozwala na mat Nd6#.", "Czarne grają najpierw e6 albo Bf5."],
    pgn: `1.e4 c6 {Obrona Caro-Kann: solidna i spokojna. Nazwa pochodzi od dwóch dziewiętnastowiecznych graczy, Horatio Caro i Marcusa Kanna. Ulubiona obrona Karpowa.}
      2.d4 d5 3.Nc3 dxe4 4.Nxe4 Nd7 {Czarne chcą zagrać drugiego skoczka na f6.}
      5.Qe2 {Podstępny ruch: hetman staje na linii e, za skoczkiem. [%cal Ge2e7]}
      Ngf6?? {Naturalny ruch, który przegrywa od razu.}
      6.Nd6# {Mat zduszony! Pionka e7 nie można użyć do bicia, bo jest związany hetmanem. [%ask Białe matują w jednym ruchu. Jak?] [%boom Mat zduszony]}` },
  { t: "Pułapka w obronie rosyjskiej", k: "pulapka", who: "w", sum: ["W obronie rosyjskiej najpierw 3...d6, potem bicie.", "Hetman na linii e grozi odsłoną.", "Odsłonięty szach wygrywa hetmana."],
    lines: [
    { who: "w", pgn: `1.e4 e5 2.Nf3 Nf6 {Obrona rosyjska: czarne kontratakują e4. Nazwa pochodzi od rosyjskiego mistrza Aleksandra Pietrowa. Na najwyższym poziomie to jedna z najsolidniejszych obron, grali ją Kramnik i Caruana.}
      3.Nxe5 Nxe4? {Czarne kopiują ruch białych. To niedokładność, która otwiera drogę pułapce.}
      4.Qe2! {Hetman atakuje skoczka e4, a za nim stoi król. [%cal Re2e4]}
      Nf6?? {Skoczek ucieka i odsłania linię e.}
      5.Nc6+ {Szach z odsłony od hetmana, a skoczek atakuje hetmana czarnych. [%ask Białe mają odsłonięty szach. Jak?] [%cal Re2e8,Rc6d8] [%boom Hetman wygrany]}` },
    { who: "b", pgn: `1.e4 e5 2.Nf3 Nf6 3.Nxe5 d6! {Prawidłowo: najpierw przegnaj skoczka. [%ask Czarne nie biją od razu na e4. Co grają?] [%cal Rd6e5]}
      4.Nf3 Nxe4 {Teraz bicie jest bezpieczne. To główna linia obrony rosyjskiej.}` }] },
  { t: "Mat szewski i obrona", k: "pulapka", who: "b", sum: ["Wczesny hetman i goniec celują w f7.", "Obrona: g6, a potem Nf6.", "Hetman wyprowadzony za wcześnie traci czas."],
    lines: [
    { who: "w", pgn: `1.e4 e5 2.Bc4 Nc6 3.Qh5 {Hetman i goniec razem celują w f7. [%cal Rh5f7,Rc4f7] [%csl Rf7]}
      Nf6?? {Czarne atakują hetmana, ale zapominają o f7.}
      4.Qxf7# {Mat szewski. [%boom Mat szewski]}` },
    { who: "b", pgn: `1.e4 e5 2.Bc4 Nc6 3.Qh5 g6! {Pionek przegania hetmana i zamyka przekątną. [%ask Czarne bronią f7 i atakują hetmana. Jak?]}
      4.Qf3 Nf6 {Skoczek zasłania f7 przed hetmanem. [%cal Gf6f7]}
      5.Ne2 Bg7 {Czarne są lepiej rozwinięte, a białe straciły czas hetmanem. [%csl Gg7]}` }] }] }];

// Zamiana linii z komentarzami na kroki lekcji. Krok to ruch (albo sama pozycja) z tekstem, strzałkami i polami.
const PIECE_PL = { N: "skoczek", B: "goniec", R: "wieża", Q: "hetman", K: "król" };
function kursKroki(pgn) { const c = new Chess(), steps = [], tags = t => { const o = { cal: [], csl: [] }; t = t.replace(/\[%(cal|csl|ask|boom|alt)\s*([^\]]*)\]/g, (_, k, v) => { v = v.trim(); if (k === "cal" || k === "csl") o[k].push(...v.split(",").filter(Boolean).map(x => ({ c: x[0], s: x.slice(1) }))); else if (k === "alt") (o.alt ??= []).push({ san: v.split(" ")[0], text: v.slice(v.indexOf(" ") + 1) }); else o[k] = v || true; return ""; }); o.text = t.replace(/\s+/g, " ").trim(); return o; };
  const note = (body, onMove) => body.split("|").forEach((part, i) => { const o = tags(part); if (i === 0 && onMove) Object.assign(onMove, o, { text: o.text }); else steps.push({ san: null, fen: c.fen(), ...o }); });
  for (const m of pgn.matchAll(/\{([^}]*)\}|(\d+\.(?:\.\.)?)|([^\s{}]+)/g)) { if (m[1] != null) { const last = steps.at(-1); note(m[1], last && last.san && last.text == null ? last : null); continue; } if (m[2]) continue;
    const [, san, nag = ""] = m[3].match(/^(.*?)([!?]{1,2})?$/), mv = c.move(san); if (!mv) throw new Error("Zły ruch " + m[3] + " w: " + pgn.slice(0, 60)); steps.push({ san: mv.san, nag, from: mv.from, to: mv.to, piece: mv.piece, captured: mv.captured, color: mv.color, flags: mv.flags, fen: c.fen(), ply: c.history().length, text: null, cal: [], csl: [] }); }
  steps.forEach(s => { s.text ??= ""; }); return steps; }
const kursLinie = l => (l.lines || [{ who: l.who, pgn: l.pgn }]).map(x => ({ who: x.who || l.who, steps: kursKroki(x.pgn) }));

// MOWA. Ten sam tekst czyta telefon i nagrywa ElevenLabs (GitHub Actions), więc liczę go w jednym miejscu.
const KURS_START = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";
const kursRuch = san => { let r; if (san.startsWith("O-O-O")) r = "długa roszada"; else if (san.startsWith("O-O")) r = "krótka roszada"; else { const m = san.match(/^([NBRQK])?[a-h]?[1-8]?(x)?([a-h][1-8])(?:=([NBRQ]))?/); if (!m) return san; r = `${m[1] ? PIECE_PL[m[1]] : "pionek"}${m[2] ? " bije" : ""} ${m[3]}${m[4] ? ", promocja na " + { N: "skoczka", B: "gońca", R: "wieżę", Q: "hetmana" }[m[4]] : ""}`; } return r + (san.includes("#") ? ", mat" : san.includes("+") ? ", szach" : ""); };
// Lata po polsku: liczebniki porządkowe w przypadku, którego wymaga zdanie („w 1858 roku” → „w tysiąc osiemset pięćdziesiątym ósmym roku”).
const ROK = { u: ["", "pierwszy", "drugi", "trzeci", "czwarty", "piąty", "szósty", "siódmy", "ósmy", "dziewiąty"], n: ["dziesiąty", "jedenasty", "dwunasty", "trzynasty", "czternasty", "piętnasty", "szesnasty", "siedemnasty", "osiemnasty", "dziewiętnasty"], d: ["", "", "dwudziesty", "trzydziesty", "czterdziesty", "pięćdziesiąty", "sześćdziesiąty", "siedemdziesiąty", "osiemdziesiąty", "dziewięćdziesiąty"], s: ["", "sto", "dwieście", "trzysta", "czterysta", "pięćset", "sześćset", "siedemset", "osiemset", "dziewięćset"], so: ["", "setny", "dwusetny", "trzechsetny", "czterechsetny", "pięćsetny", "sześćsetny", "siedemsetny", "osiemsetny", "dziewięćsetny"] };
const kursRok = (y, c = "m") => { y = +y; const th = Math.floor(y / 1000), h = Math.floor(y / 100) % 10, r = y % 100; let pre = th === 1 ? "tysiąc" : th === 2 ? "dwa tysiące" : "", ord;
  if (!h && !r) { ord = th === 2 ? "dwutysięczny" : "tysięczny"; pre = ""; } else if (!r) ord = ROK.so[h]; else { if (h) pre += " " + ROK.s[h]; ord = r < 10 ? ROK.u[r] : r < 20 ? ROK.n[r - 10] : ROK.d[Math.floor(r / 10)] + (r % 10 ? " " + ROK.u[r % 10] : ""); }
  const odm = c === "m" ? ord : ord.split(" ").map(x => /y$/.test(x) ? x.slice(0, -1) + (c === "d" ? "ego" : "ym") : /i$/.test(x) ? x + (c === "d" ? "ego" : "m") : x).join(" "); return (pre ? pre.trim() + " " : "") + odm; };
const kursLata = t => t.replace(/\b([Ww]e?|[Pp]o)\s+(1[0-9]{3}|20[0-9]{2})\s*(?:r\.|roku)(?=\W|$)/g, (_, p, y) => `${p} ${kursRok(y, "l")} roku`)
  .replace(/\b([Zz]|[Oo]d|[Dd]o|[Ss]przed|[Oo]koło|[Kk]oło)\s+(1[0-9]{3}|20[0-9]{2})\s*(?:r\.|roku)(?=\W|$)/g, (_, p, y) => `${p} ${kursRok(y, "d")} roku`)
  .replace(/\b(1[0-9]{3}|20[0-9]{2})\s*(?:r\.|roku)(?=\W|$)/g, (_, y) => `${kursRok(y, "d")} roku`)
  .replace(/\b([Ww]) roku (1[0-9]{3}|20[0-9]{2})\b/g, (_, p, y) => `${p} roku ${kursRok(y, "l")}`)
  .replace(/\b([Ww]e?) (1[5-9][0-9]{2}|20[0-9]{2})\b/g, (_, p, y) => `${p} ${kursRok(y, "l")} roku`)
  .replace(/([,(]\s*)(1[5-9][0-9]{2}|20[0-9]{2})(?=\s*[)\]])/g, (_, p, y) => `${p}rok ${kursRok(y)}`)
  .replace(/\b([Rr]ok) (1[0-9]{3}|20[0-9]{2})\b/g, (_, p, y) => `${p} ${kursRok(y)}`);
// Zapis szachowy do czytania: ruchy z numerem i bez („Bxf7+”, „…Qh4”, „exd5”, „O-O”) jako słowa. Same pola („atak na f7”) zostają.
const SAN_RE = "O-O(?:-O)?|[KQRBN][a-h]?[1-8]?x?[a-h][1-8](?:=[QRBN])?[+#]?|[a-h]x[a-h][1-8](?:=[QRBN])?[+#]?|[a-h][1-8](?:=[QRBN])?[+#]";
const kursGlos = t => kursLata(t || "").replace(/(\d+)\.(?:\.\.|…)?\s?(O-O(?:-O)?|[NBRQK]?[a-h]?[1-8]?x?[a-h][1-8](?:=[NBRQ])?[+#]?)[!?]*/g, (_, n, s) => kursRuch(s))
  .replace(new RegExp(`(?:\\.\\.\\.|…)\\s?(${SAN_RE}|[a-h][1-8])[!?]*`, "g"), (_, s) => kursRuch(s))
  .replace(new RegExp(`(^|[\\s(„"'/])(${SAN_RE})[!?]*(?=$|[\\s,.;:)!?”"'/])`, "g"), (_, p, s) => p + kursRuch(s))
  .replace(/([a-h][1-8]|roszada)((?:, (?:szach|mat))?) (?=(?:pionek|skoczek|goniec|wieża|hetman|król|krótka|długa)\b)/g, "$1$2, ");
// Film lekcji: kolejne linie sklejone w jedną taśmę. Druga linia zaczyna się od cofnięcia do miejsca, w którym się rozchodzą.
function kursTasma(L) { if (L.track) return L.track; const out = []; let prev = null;
  L.lines.forEach((x, li) => { let from = 0; const sans = x.steps.filter(s => s.san);
    if (prev) { const a = prev.steps.filter(s => s.san).map(s => s.san); let k = 0; while (k < a.length && k < sans.length && a[k] === sans[k].san) k++; from = x.steps.indexOf(sans[k]); if (from < 0) from = x.steps.length;
      const side = x.who !== prev.who ? (x.who === "w" ? "Teraz od strony białych. " : x.who === "b" ? "Teraz od strony czarnych. " : "") : "";
      out.push({ li, san: null, back: true, fen: k ? sans[k - 1].fen : KURS_START, text: `${side}Wracamy do pozycji przed ruchem ${Math.floor(k / 2) + 1}${k % 2 ? " czarnych" : ""}.`, cal: [], csl: [] }); }
    x.steps.slice(from).forEach(s => out.push({ ...s, li })); prev = x; });
  return (L.track = out); }
// Co mówi lektor w danym kroku: ruch po polsku i komentarz; lead to długość części z ruchem (do podświetlania napisów)
const kursMowa = f => { const lead = f.san ? kursRuch(f.san) + ". " : ""; return { lead: lead.length, text: f.text ? lead + kursGlos(f.text) : "" }; };
const kursPytanie = f => (f.ask === true ? `Twój ruch. Znajdź ruch ${f.color === "w" ? "białych" : "czarnych"}.` : "Twój ruch. " + kursGlos(f.ask));
// Skrót tekstu (FNV-1a), nazwa pliku nagrania
const kursHash = t => { let h = 0x811c9dc5; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 0x01000193); } return (h >>> 0).toString(36) + t.length.toString(36); };
// Wszystko, co lektor może powiedzieć w lekcjach
const kursNagrania = () => { const out = new Set(); for (const k of KURSY) for (const L of k.lessons) { const lines = L.lines?.[0]?.steps ? L : { ...L, lines: kursLinie(L) }; for (const f of kursTasma(lines)) { const m = kursMowa(f); if (m.text) out.add(m.text); if (f.ask) out.add(kursPytanie(f)); for (const a of f.alt || []) out.add("Też dobrze. " + kursGlos(a.text)); } } return [...out]; };
