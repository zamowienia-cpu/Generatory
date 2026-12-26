# Fajna Fabryka — generatory

Uruchom lokalnie `python -m http.server 3000` i przejdź do /generatory/. Do publikacji wystarczy katalog generatory w katalogu głównym strony. Projekt nie wymaga kompilacji.

Wymiary zewnętrzne w mm obejmują pokrywkę. W wariancie laserowym wpisz zmierzoną grubość sklejki. Generator dobiera nieparzystą liczbę odcinków krawędzi i tworzy pasujące ząbki na dnie i ścianach. Opcjonalne wieko stałe ma ząbki. W pokrywce zdejmowanej przyklej mniejszą wkładkę centralnie pod wiekiem (0,25 mm luzu na stronę). W wariancie z otworem wyrównaj otwory Ø20 mm.

Eksport SVG 1∶1 ma czerwone kontury (domyślnie 0,01 mm, do wyboru także 0,05, 0,10 i 0,20 mm) i niewidoczny podpis w metadanych. Podgląd PNG przedstawia rozkrój z pogrubionymi liniami na białym tle i służy wyłącznie do oglądania. Kerf to pełna szerokość rzazu. Ścieżki zewnętrzne przesuwają się na zewnątrz o połowę rzazu, a promień otworu maleje o tę samą wartość. Nie stosuj kompensacji dwukrotnie. Przy kompensacji w sterowniku ustaw 0 w generatorze. Przed produkcją sprawdź skalę, pole robocze i dopasowanie na próbce sklejki.

Wariant STL to otwarta bryła z dnem i ścianami o jednakowej grubości. Importuj w mm.

Testy uruchom poleceniem `python test.py` z pakietem playwright i Chromium w /usr/bin/chromium.

## Publikacja na OVH

W OVH w sekcji Multisite sprawdź folder główny fajnafabryka.pl. Utwórz w nim pusty katalog generatory i osobne konto z dostępem SFTP tylko do tego katalogu.

W Settings → Secrets and variables → Actions w repozytorium Generatory ustaw zmienne w Variables.

- OVH_FTP_HOST — nazwa hosta SFTP z OVH
- OVH_FTP_USER — login nowego konta
- OVH_FTP_DIR — kropka, jeśli konto startuje w katalogu generatorów
- OVH_SFTP_FINGERPRINT — zweryfikowany odcisk SHA256 klucza hosta. Przy tym samym serwerze i porcie użyj zaufanej wartości z GRY.
- OVH_SFTP_PORT — opcjonalnie, domyślnie 22

W Secrets ustaw OVH_FTP_PASSWORD. Pierwsze wdrożenie uruchom w Actions → Wdróż generatory na OVH → Run workflow na main. Następne zmiany w generatory/ lub konfiguracji wdrożenia na main trafią na serwer automatycznie. Skrypt sprawdza powiązanie katalogu z publicznym adresem za pomocą tymczasowego pliku tekstowego, wgrywa pliki śledzone w generatory/ i porównuje publiczny index.html z wersją z repozytorium. Nie usuwa starych plików.

## Odwiedziny

Katalog i generator używają wspólnego licznika. PHP z PDO SQLite zapisuje sumę w katalogu fabryka-generatory-data obok katalogu głównego witryny. Ciasteczko fabryka_generatory_visit zapobiega ponownemu naliczeniu przez 30 minut. GET /generatory/visits.php odczytuje sumę bez naliczania. Na serwerze statycznym licznik pozostaje ukryty.

## Projekty na laser

Sekcja Top 10 to wybór redakcyjny. Każdy projekt ma własną stronę i miniaturę. Wspólna geometria w laser.js generuje kontury cięcia i opcjonalny grawer. Wymiary podawane są w mm, do obszaru SVG dodajemy margines 2 mm. W tych projektach kompensację rzazu ustaw w programie lasera. Krzywe znaków pochodzą z DejaVu Sans Bold (generatory/font-license.txt). Tekst jest przetwarzany lokalnie.

Testy stron, SVG i PNG uruchom poleceniem `python test_laser.py` z katalogu repozytorium.

## Kolekcja pudełek

Pod adresem /generatory/#pudelka jest dziesięć dodatkowych modeli. Parametr model w adresie generatora wybiera wariant z listy variants. Parametry i podglądy pozostają pod wspólnym adresem kanonicznym /generatory/pudelka/. Kategorie są dostępne przez parametr kategoria w katalogu. Testy filtrów, rozkrojów i pobierania uruchamia polecenie `python test_boxes.py`.

Wysokość nosidła oznacza wysokość korpusu bez wystającej rączki. Środkowa płyta i przegrody są wklejane. Sznurek i gałkę należy dokupić osobno. Przed użyciem sprawdź spasowanie i wytrzymałość gotowej konstrukcji.

## Pudełka warstwowe

Adres /generatory/ksztalty/ obsługuje sześć profili. Parametr model wybiera kształt początkowy. Każdy projekt zawiera dno, od 2 do 30 ramek i opcjonalnie wieko z wkładką. Wysokość jest wielokrotnością grubości sklejki. Wymiary pomijają grubość warstw kleju. Do cięcia używaj SVG, do podglądu PNG. Testy profili i eksportu uruchom poleceniem `python test_shapes.py`.

### Puzzle

Kategoria `?kategoria=puzzle` udostępnia 10 kształtów po trzy liczby elementów.
Przykładowy link to `puzzle/?model=motyl&ile=36`. Wymiary są w mm.
SVG zawiera wspólne linie cięcia i obrys, a kolorowy PNG służy do podglądu.

Dane geometryczne są w repozytorium i działają w przeglądarce bez Pythona.
Aby je przeliczyć, zainstaluj `numpy shapely==2.2.0 svgpathtools` i wykonaj
`python make_puzzles.py`. Test `python test_puzzles.py` wymaga również
Playwright i Chromium. Sprawdza linki, pobieranie i liczbę zamkniętych pól
w SVG dla wszystkich trzech rodzajów krawędzi.

### Pudełka FLEX

Kategoria `?kategoria=flex` zawiera 13 projektów i próbkę. Generator
`flex/?model=chlebak` korzysta z lokalnych skryptów bez zależności.
Wymiary profili podawane są przed owinięciem pasem. Długość gięcia
jest liczona na połowie grubości płyty. Kerf kompensuje obrysy i otwory.
Pojedyncze linie zawiasów pozostają na osi cięcia.
Modele wymagają prób materiałowych, zwłaszcza dla rolety i uchwytu.

Test `python test_flex.py` wymaga Playwright, Chromium i Shapely 2.
Sprawdza geometrię, widok mobilny i eksport plików.

### Katalog

Na stronie głównej są kafelki kategorii laserowych. Adres
`?kategoria=all` pokazuje wszystkie projekty do cięcia. Dział
`druk-3d/` prowadzi do formularza STL. Dotychczasowy parametr
`?kategoria=druk` przekierowuje do tego działu. Nawigację, stare linki
i układ mobilny sprawdza `python test_catalog.py`.

### Kuwety

W katalogu `?kategoria=kuwety` dostępne są tacki na dokumenty A4 i A5,
kuwety warsztatowe i organizer. Wymiary wejściowe są wewnętrzne.
Wspólny plik `arkusz.js` obsługuje kompensację obrysów i rozmieszczanie
części dla kuwet i FLEX. Testy `python test_trays.py` oraz
`python test_flex.py` wymagają Shapely 2, Playwright i Chromium.

### Strony projektów i mapa witryny

Każdy projekt ma własny adres bez parametrów. Treści wariantów pochodzą z
`seo/projekty.txt` i `seo/puzzle.txt`, a uzupełnienia dziesięciu samodzielnych
generatorów z `seo/porady.txt`. Po zmianie treści, danych puzzli lub HTML
generatora nadrzędnego uruchom `python make_seo.py` i dołącz wygenerowane strony
oraz `generatory/sitemap.xml` do commita. Skrypt nie potrzebuje bibliotek zewnętrznych.
Nie edytuj ręcznie plików wariantów z atrybutem `data-model` w elemencie HTML.
Usunięcie projektu wymaga także usunięcia jego katalogu z repozytorium.

`python test_seo.py` sprawdza metadane, mapę, zawartość katalogów i działanie
generatorów w Chromium. Stare adresy z parametrami modelu obsługuje
`generatory/projekty.js` po stronie przeglądarki. Wdrożenie nie wysyła
zgłoszeń do Google Search Console.

### Prostokątne puzzle na wymiar

Pod adresem `puzzle/prostokatne/` działa niezależny formularz do projektowania
siatki 1–50 kolumn i 1–50 rzędów (minimum 2 elementy). Wymiary zewnętrzne
dotyczą obrysu cięcia, dokument SVG ma dodatkowo po 2 mm marginesu.
`siatka.js` wyznacza wspólne wierzchołki i krawędzie w mm. Podgląd i eksport
korzystają z tego samego kodu co gotowe warianty. Test `test_puzzles.py`
sprawdza oba tryby, w tym podział na 2500 elementów.

[Plan rozbudowy katalogu i stan prac](ROADMAP.md)

## Napisy i toppery

Generator w `generatory/napisy/` pracuje lokalnie w przeglądarce. Operacje na wielokątach wykonuje Clipper 6.4.2 (pakiet npm clipper-lib, plik zminimalizowany przez Terser, licencje Boost.txt i JSBN.txt). Zestaw obrysów zawiera Pacifico Regular (SIL OFL, Pacifico.txt) oraz DejaVu Sans Bold i Serif Bold (font-license.txt).

Aby odtworzyć obrysy, zainstaluj fonttools i fonty DejaVu, a następnie uruchom `python fonty.py /ścieżka/do/Pacifico-Regular.ttf`. Źródłem Pacifico jest [Google Fonts](https://github.com/google/fonts/tree/main/ofl/pacifico). Zmiany w szablonie i treściach SEO uwzględnij przez `python make_seo.py`. Test `python test_napisy.py` wymaga Playwright, Chromium i Shapely.

## Panele ażurowe

Wspólny silnik 20 wzorów znajduje się w `generatory/azury/azury.js`. Korzysta z lokalnej kopii Clippera w katalogu napisów. Współrzędne obliczeń wielokątów są w mikrometrach, a interfejs i SVG używają milimetrów. Każde pole wzoru jest przycinane do panelu i cofane o połowę sumy szerokości mostka oraz rzazu. Przy podziale motywu na fragmenty generator zachowuje większe otwory, które spełniają warunek odstępu. Pomija otwory poniżej 1 mm² lub niemieszczące koła o średnicy 0,6 mm.

Test `python test_azury.py` używa Playwright, Chromium i Shapely 2. Sprawdza geometrię z eksportowanych ścieżek, odstępy i ramkę, powtarzalność Voronoi, eksport oraz przenoszenie wymiarów.

## Kalkulator kosztów cięcia

Strona `generatory/kalkulator/` czyta SVG lokalnie i oblicza koszt według powierzchni, pełnych arkuszy lub ceny materiału za sztukę. Stawki początkowe są przykładowe. Cena netto na sztukę uwzględnia marżę od sprzedaży i jest zaokrąglana w górę do grosza. VAT naliczany jest od sumy netto serii. CSV i wydruk są wewnętrzną kalkulacją z kosztami.

Skrypt `wycen.js` dołączany przez `make_seo.py` przekazuje aktualny projekt do nowej karty w tej samej domenie. Importer tworzy podgląd wyłącznie ze współrzędnych zmierzonych ścieżek. Wspiera proste style klas i atrybuty SVG. Teksty wymagają zamiany na krzywe, a kopie rozwinięcia. Do normalizacji krzywych służy lokalny svgpath 2.6.0 (MIT, svgpath-LICENSE.txt). Plik można odtworzyć poleceniem `esbuild node_modules/svgpath/index.js --bundle --minify --global-name=svgpath --outfile=generatory/kalkulator/svgpath.js`. Test integracyjny uruchamia się przez `python test_kalkulator.py`.

## Nesting SVG

Strona `generatory/nesting/` korzysta z lokalnego parsera geometrii kalkulatora. Przycisk „Ułóż na arkuszu” przekazuje bieżący SVG do nowej karty w tej samej domenie. Przetwarzanie i eksport ZIP odbywają się w przeglądarce. Biblioteka fflate 0.8.2 pochodzi z pliku `umd/index.js` pakietu npm (licencja MIT w `fflate-LICENSE.txt`).

Automatyczne grupowanie zachowuje stykające się i zagnieżdżone obrysy. Dla luźnych detali wymagających niezmiennych pozycji wybierz „Cały plik razem”. Algorytm MaxRects porównuje cztery kolejności części i trzy sposoby wyboru pozycji. Operuje na prostokątach ograniczających w mikrometrach i dopuszcza opcjonalny obrót o 90°. Zajętość obejmuje także niewykorzystane przestrzenie wewnątrz tych prostokątów. Nie jest to dokładny pomiar odpadu ani gwarancja najkrótszego rozkroju.

Test `python test_nesting.py` sprawdza odstępy, marginesy, obrót, grupowanie, zachowanie graweru, eksport i połączenie z kalkulatorem. Do sprawdzenia pozostałych funkcji użyj `python test_kalkulator.py`, `python test_catalog.py` i `python test_seo.py`.

## Stojaki i podstawki

W katalogu `generatory/stojaki/` jest 12 modeli. Plik `stojaki.js` wylicza profile boków, czopy, gniazda i naklejane półki. Zewnętrzna szerokość obejmuje sklejkę obu boków. Luz powiększa każdy wymiar gniazda łącznie, przed kompensacją rzazu. Test `python test_stojaki.py` sprawdza miniatury, rozkroje, pasowanie i pobieranie plików. Projekty wymagają prób materiałowych i sprawdzenia stateczności.

## Ekspozytory sklepowe

Kategoria `generatory/ekspozytory/` zawiera sześć paneli, cztery kieszenie i pięć tac na produkty. Wymiary zewnętrzne obejmują stopę lub dno. Gniazda czopów uwzględniają luz, a otwory produktowe mają zadany wymiar po kompensacji kerfu. Zapas na wkładanie przedmiotu należy dodać do wymiaru otworu. Test `python test_ekspozytory.py` sprawdza eksport, liczbę części, otwory i obsługę błędnych parametrów.

## Organizery biurkowe

W `generatory/organizery/` jest 10 modeli klejonych na pełnym dnie. Front i plecy mają szerokość dna, boki mieszczą się między poprzecznymi ściankami. Podgląd wylicza wolną przestrzeń każdego typu komory. Test `python test_organizery.py` sprawdza bilans wymiarów, liczbę części, miniatury, eksport SVG i PNG oraz blokadę niepoprawnego rozkroju.

## Dekoracje świąteczne

W `generatory/swieta/` jest 25 projektów. Choinki 3D korzystają z dwóch szczelin o głębokości połowy wysokości, figurki mają stopy do przyklejenia, osłony są wyłącznie do lamp LED. Kalendarze mają 24 miejsca na lekkie zawieszki i dwa otwory nośne. `numery.svg` to osobny arkusz A4 do druku na papierze. Test `python test_swieta.py` sprawdza m.in. liczbę części, otwory, kompensację szczelin, numerację i eksport.

## Ślub i wesele

W `generatory/slub/` jest 15 modeli. Wpisy z maksymalnie 30 niepustych wierszy są zamieniane na krzywe DejaVu Sans lub Serif w przeglądarce. Plik zawiera czerwone obrysy cięcia i niebieskie wypełnienia do grawerowania. Lista gości nie jest umieszczana w metadanych, ale jest widoczna na rysunku. Tryb bez graweru daje pojedynczy komplet. Test `python test_slub.py` sprawdza eksport, zachowanie graweru przy rozkroju i limity serii. Czas grawerowania trzeba wycenić osobno.

## Dekoracje domu

Kategoria `generatory/dekoracje/` zawiera 15 projektów. Każdy wiersz tworzy osobny komplet, a pionowa kreska rozdziela dwa napisy na jednej dekoracji. Grawer korzysta z tego samego modułu `generatory/grawer.js` co kategoria ślubna. Wymiary ramek dotyczą jednej odbitki, wymiary kwietników obejmują całą konstrukcję. Testy `python test_dekoracje.py` i `python test_slub.py` sprawdzają oba zastosowania graweru, rozkładanie na arkuszach i eksport.

## Gry planszowe i łamigłówki

W `generatory/planszowe/` znajduje się 15 generatorów tradycyjnych gier i łamigłówek. Widok pokazuje przykładową partię lub rozwiązanie. Eksport obejmuje również żetony spoza podglądu. Czerwone obrysy służą do cięcia, niebieskie wypełnienia do grawerowania. W przesuwance luz dotyczy każdej strony całego zestawu kafelków. Test `python test_planszowe.py` sprawdza m.in. kompletność domina, pary, oba warianty warcabów, powierzchnie figur, luz ramki i eksport.

## Ogród i zwierzęta

W `generatory/ogrod/` znajduje się 10 projektów. Budki mają domyślną grubość desek 20 mm. SVG z zerową kompensacją rzazu można wykorzystać jako szablon 1:1 do obróbki ręcznej. Rozkrój nie obejmuje okuć, mocowań ani ręcznego dopasowania krawędzi pod dachem. Wymiary budki należy zweryfikować dla wybranego gatunku. Test `python test_ogrod.py` sprawdza części, geometrię dachu, układ otworów, walidację grubości i eksport.

## Opakowania kartonowe

W `generatory/kartony/` jest 20 konstrukcji. Czerwone ścieżki służą do cięcia. Niebieskie ścieżki są liniami bigowania i nie podlegają kompensacji kerfu. Podane wymiary dotyczą osi zgięć. Grubość kartonu i luz służą m.in. do obliczenia dopasowania wieka i obwoluty. Przed serią należy złożyć próbkę. Kalkulator domyślnie wycenia cięcie, czas bigowania można doliczyć osobno. Test `python test_kartony.py` sprawdza eksport, kolory oraz długość bigów przed rozkrojem i po nim.

## Elementy techniczne

W katalogu `generatory/techniczne/` znajduje się 12 generatorów SVG. Koła i listwa mają kąt przyporu 20°. Koła mają ewolwentowe boki zębów i uproszczoną stopę bez zaokrąglenia. Projekty służą do makiet i prób pasowania. Przed cięciem kompletu warto sprawdzić kerf i luz na próbce materiału.

Test `python test_techniczne.py` wymaga Playwright i Chromium. Sprawdza miniatury, eksport SVG, podgląd PNG pary kół, rozstaw osi i liczbę otworów.

## Modele przestrzenne

W folderze `generatory/modele/` znajduje się 8 dinozaurów, 10 zwierząt i 7 pojazdów. Tułów łączy się z podporami na krzyż. Pojazdy mają dwa boki ze stałymi kołami i dwie poprzeczki. Wymiary podglądu opisują złożoną dekorację. Długość zmienia skalę profilu, a szerokość nacięć zależy od sklejki, luzu całkowitego i kerfu.

Test `python test_modele.py` sprawdza miniatury, pobranie SVG oraz liczbę, położenie i szerokość nacięć przy sklejce 3,2 mm, luzie 0,1 mm i kerfie 0,18 mm.

## Kody QR

Sześć projektów w `generatory/qr/` korzysta z lokalnej biblioteki qrcode-generator 2.0.4 (MIT, licencja w folderze QR). Dane i pliki logo pozostają w przeglądarce. Kod zawiera dane możliwe do odczytania przez każdego posiadacza pliku. Przykładowe dane kontaktowe i sieć są fikcyjne.

Czarny grawer zawiera czteromodułowy margines bez znakowania. Obie tabliczki mają opcjonalny czerwony obrys do cięcia. Logo PNG/JPG jest zamieniane na jednobarwne ścieżki obok kodu. Wymiary podane na stronie są nominalne. Plik z obrysem uwzględnia dodatkowo kerf i grubość linii.

Test `python test_qr.py` wymaga Playwright, Chromium, Pillow i zxing-cpp. Niezależny dekoder odczytuje PNG oraz wyrenderowane SVG i porównuje bajty z oczekiwanymi danymi.

## Kalibracja lasera

W `generatory/kalibracja/` są cztery próby cięcia i matryca grawerowania. Ramka i wkładka powstają bez kompensacji. Kalkulator wyznacza pełny kerf z połowy różnicy ich wymiarów. Test ząbków podaje całkowitą różnicę między gniazdem i zębem. Próbki gięcia zachowują nacięcia jednośladowe. Na wzorniku otworów widnieją średnice docelowe.

W matrycy osobne czarne ścieżki mają identyfikatory w rodzaju `p10-v100` dla 10% i 100 mm/s. SVG nie steruje laserem. Parametry każdej operacji należy ustawić w programie urządzenia. Test `python test_kalibracja.py` sprawdza kalkulator, wymiary, eksport i zakresy matrycy.

## Pudełka z pokrywkami do druku 3D

Projekty w dziale `druk-3d` wykorzystują `bryly.js` do budowy dwóch zamkniętych siatek i `pokrywy.js` do ich wyświetlania oraz zapisu w binarnym STL. Szablon podstron znajduje się w `seo/pokrywy.html`. Luz podajemy na stronę. Wcisk zatrzasku to odrębny parametr. Gwint jest prawy i przeznaczony do kompletu z generatora.

- `node test_bryly.js` sprawdza zamknięcie i orientację siatek oraz wysokości po serializacji do STL.
- `python test_pokrywy.py` sprawdza podgląd i pobieranie plików w Chromium z Playwright.
- `python test_pasowanie.py` uruchamia test siatek i kontroluje przenikanie brył, w tym wkręcanie pokrywy. Wymaga numpy, trimesh i manifold3d. Symulacja geometryczna nie uwzględnia odkształcenia tworzywa ani tolerancji drukarki.

## Uchwyty ścienne i organizery 3D

Parametry sześciu modeli są w `seo/organizacja.json`. Po zmianie szablonu lub ustawień uruchom `python make_seo.py`. Silnik `generatory/druk-3d/organizacja.js` generuje zewnętrzne powierzchnie połączonych ścian i wykonuje dwa przelotowe otwory w uchwytach. Do kieszeni podaje się wymiary wewnętrzne, a do wkładów biurkowych wymiary zewnętrzne. Nośność uchwytów wymaga prób fizycznych.

- `node test_organizacja.js` sprawdza zamknięcie siatek STL, wymiary, średnice i rozstaw otworów dla 18 konfiguracji.
- `python test_organizacja.py` sprawdza podglądy, zmianę wymiarów i eksport w Chromium z Playwright.

## Doniczki z podstawkami

Cztery generatory w dziale druku 3D korzystają z szablonu `seo/doniczki.html` i geometrii `generatory/druk-3d/doniczki.js`. Średnice zewnętrzne obejmują żebra lub określają okrąg opisany na wielokącie. Odpływ ustawiony na 0 zamyka dno. Podstawka ma trzy podpory wysokie na 2 mm. Jej luz jest liczony przy krawędzi rantu. Po zmianie parametrów pobierz oba pliki STL ponownie.

Test `python test_doniczki.py` wymaga Playwright z Chromium, numpy, trimesh i manifold3d. Sprawdza wymiary odpływu, zamknięcie siatek oraz kontakt z podstawką dla 16 kompletów STL. Szczelność wydruków wymaga próby na materiale.

## Personalizowane napisy 3D

Cztery projekty w dziale druku 3D korzystają z lokalnych konturów znaków i biblioteki Clipper z działu laserowego. Triangulację płaskich powierzchni wykonuje Earcut 3.0.2 (ISC, `generatory/druk-3d/earcut-LICENSE.txt`). Ustawienia startowe są w `make_seo.py`, a szablon w `seo/napisy3d.html`.

Plik `*-model.stl` zawiera całą bryłę. Do druku dwukolorowego wczytaj tylko parę `*-baza.stl` i `*-tekst.stl` jako dwie części tego samego obiektu bez zmiany położenia. Napis wklęsły ma opcjonalne wypełnienie do wspólnego druku na równi z powierzchnią. Osobne litery i ich akcenty mogą tworzyć kilka rozłącznych brył.

Test `python test_napisy3d.py` korzysta z Chromium, Playwright, trimesh i manifold3d. Sprawdza wymiary, zamknięcie siatek, brak nakładania objętości oraz zgodność plików po podziale na kolory.

## Części techniczne do druku 3D

Parametry sześciu generatorów definiuje `seo/technika.json`. Po zmianie wartości uruchom `python make_seo.py`. Plik `generatory/druk-3d/technika.js` generuje modele z kanałem przelotowym. Redukcja ma dwa gniazda, adapter odkurzacza ma gniazdo i króciec. Luz to wartość na stronę. W kole zębatym luz obwodowy jest wartością dla całej pary. Zęby mają profil ewolwentowy 20° z uproszczoną stopą.

Test `python test_technika3d.py` wymaga Playwright, Chromium, trimesh i manifold3d. Weryfikuje wymiary wyeksportowanych STL, drożność otworów, poprawność siatek i brak przenikania kół 20/40 w 25 położeniach. Pasowanie wydruków i ich trwałość trzeba ocenić na fizycznych próbkach.

## Wyszukiwarka i ustawienia

Po zmianie kart lub podstron uruchom `python make_seo.py`, aby odświeżyć również `generatory/indeks.json`. Indeks obejmuje projekty SVG i STL oraz kalkulator i nesting. Filtrowanie odbywa się w przeglądarce.

`warsztat.js` zapisuje w localStorage ulubione oraz maksymalnie 20 ostatnich różnych zestawów parametrów projektów. Po zmianie pola czeka 750 ms. Historia obejmuje liczby, pola wyboru i opcje list, pomija treści tekstowe, dane sieci i pliki. Link przywracania zawiera tylko lokalny identyfikator wpisu. Kalkulator i nesting można dodać do ulubionych, ale nie mają historii. Test przeglądarkowy uruchom poleceniem `python test_warsztat.py`.

## Narzędzia graficzne i stopka

Pliki `seo/grafika.txt`, `seo/grafika.html` i `seo/grafika.py` definiują opisy, szablon i karty narzędzi. Uruchom `python make_seo.py` po zmianach. To polecenie dodaje też wspólną informację edukacyjną do każdej strony w mapie. Pliki zdjęć są przetwarzane lokalnie przez `generatory/grafika/studio.js`. Program przyjmuje PNG i JPEG do 20 MB, o proporcjach od 1:4 do 4:1. Przy imporcie PNG do programu lasera podaj wyświetloną szerokość w mm.

Test `python test_grafika.py` wymaga Playwright, Chromium, Pillow i trimesh. Sprawdza stopkę, eksport po wczytaniu grafiki oraz geometrię plików. Fizyczne pasowanie, kontrast i wytrzymałość wymagają próby na materiale.

## Zabawki edukacyjne

Kategoria `edukacja` zawiera 20 pomocy do zajęć z dorosłym. Plik `generatory/edukacja/edukacja.js` opisuje modele i geometrię w mm. Wykorzystuje wspólne mechanizmy grawerowania, kompensacji kerfu, układania i eksportu. Dane opisowe i wskazówki do ćwiczeń są w sekcji `[edukacja]` pliku `seo/projekty.txt`.

Po zmianach modeli uruchom `node seo/edukacja.cjs` dla miniaturek i `python make_seo.py` dla podstron, indeksu i mapy. Test `python test_edukacja.py` wymaga Node.js i Shapely. Kontroluje obrysy, otwory, położenie grawerów i luz w 60 konfiguracjach. Nie ocenia bezpieczeństwa gotowego przedmiotu ani faktycznego pasowania po cięciu.

## Mechanizmy drewniane

W `generatory/mechanizmy/mechanizmy.js` znajduje się 15 modeli demonstracyjnych do ręcznego obracania. SVG zawiera części ze sklejki. Osie, łączniki, dystanse i pasy są zewnętrzne. Suwak pokazuje rzut ruchu bez symulacji tarcia lub ugięcia. Przerywane okręgi pomocnicze i paski występują tylko w podglądzie. Koła mają ewolwentę 20° z uproszczoną stopą i równym podziałem luzu obwodowego. Model planetarny ma nieruchome słońce i trzy satelity bez wieńca.

Miniatury odświeża `node seo/mechanizmy.cjs`. Po zmianie opisów w sekcji `[mechanizmy]` pliku `seo/projekty.txt` uruchom `python make_seo.py`. Test `python test_mechanizmy.py` wymaga Node.js i Shapely. Obejmuje kontury, grawer, próbki zazębienia oraz wybrane zależności geometryczne w 37 położeniach dla każdej z 45 konfiguracji. Montaż i pasowanie trzeba sprawdzić na fizycznej próbie.

## Meble miniaturowe

Kategoria `meble` zawiera 20 modeli klejonych na styk. Wymiary oryginału są podawane w mm i dzielone przez mianownik skali. Grubość sklejki, kerf oraz grubość linii pozostają w rzeczywistych mm. Generator `generatory/meble/meble.js` wyprowadza rozkrój i rzut z tych samych płyt. Widok rozsunięty służy wyłącznie do prezentacji. Domyślne ustawienia to 1:12 i sklejka 2 mm.

Po zmianie modeli odśwież miniatury poleceniem `node seo/meble.cjs`. Opisy w sekcji `[meble]` pliku `seo/projekty.txt` przetwarza `python make_seo.py`. Test `node test_meble.cjs` sprawdza wymiary, kompensację kerfu, położenie otworów i graweru oraz styki i kolizje prostopadłościennych płyt. Nie ocenia trwałości połączeń klejonych.

## Opakowania prezentowe

Kategoria `?kategoria=opakowania` prowadzi do 20 modeli w `generatory/prezenty/`. Istniejący filtr `?kategoria=prezenty` zachowuje wcześniejszy zestaw ozdób. Wymiary wejściowe opisują wnętrze przed montażem przegród albo format papieru. Luz mechaniczny jest niezależny od kerfu. Napis jest zamieniany na ścieżki bez dodawania tekstu do metadanych. Wspólny rzut paneli mebli i opakowań znajduje się w `generatory/panele.js`.

Miniatury tworzy `node seo/prezenty.cjs`. Po zmianie opisów w sekcji `[prezenty]` uruchom `python make_seo.py`. Test `python test_prezenty.py` wymaga Node.js i Shapely. Sprawdza 80 rozkrojów i kolizje prostokątnych płyt w 1680 położeniach. Nie obejmuje właściwości kleju, grubości wstążek ani wykończenia materiału.

## Organizacja warsztatu

Kategoria `?kategoria=warsztat` zawiera 25 projektów z `generatory/warsztat/narzedzia.js`. Luz powiększa cały wymiar otworu. Kompensacja kerfu przesuwa obrys o połowę szerokości cięcia na stronę. Niebieskie ścieżki oznaczają grawer. Przed montażem sprawdź dopasowanie na próbce. Dobierz osobno pręty, rzepy, mocowania i dystanse.

Po zmianie modeli uruchom `node seo/warsztat.cjs`, a po zmianie opisów w sekcji `[warsztat]` pliku `seo/projekty.txt` uruchom `python make_seo.py`. Test `python test_warsztat_laser.py` wymaga Node.js i Shapely. Sprawdza 100 rozkrojów, położenie graweru, styki płyt i kolizje. Testy geometryczne nie określają nośności.

## Szablony malarskie

Kategoria `?kategoria=szablony` udostępnia 4 szablony tekstowe i 16 powtarzalnych motywów. Plik `generatory/szablony/wzory.js` korzysta z krojów i mechanizmu łączenia wysp w `napisy/geometria.js`. Efekt malowania przedstawia nominalne otwory, PNG pokazuje rozkrój, a SVG zawiera kompensację kerfu. Tekst użytkownika jest zamieniany na kontury i pomijany w metadanych. Do zachowania naprzemiennego układu przy powtórzeniach dobierz parzystą liczbę rzędów i kolumn.

Miniatury odtworzysz przez `node seo/szablony.cjs`. Po zmianie sekcji `[szablony]` w `seo/projekty.txt` uruchom `python make_seo.py`. Test `python test_szablony.py` z Node.js i Shapely sprawdza zamknięcie ścieżek, format i spójność arkusza po symulacji rzazu. Wytrzymałość mostków wymaga próby na docelowym materiale.

## Dekoracje ścienne

Kategoria `?kategoria=scienne` obejmuje cztery mandale, pięć portretów zwierząt, trzy drzewa życia i osiem pejzaży. `generatory/scienne/obrazy.js` wyprowadza podgląd i rozkrój z tych samych warstw. Wewnętrzne otwory o powierzchni poniżej 2 mm² lub niemieszczące koła o średnicy 0,9 mm są pomijane przed kompensacją rzazu. Kolejność części biegnie od tyłu do przodu. Paleta i rozsunięcie dotyczą podglądu. Grubość obrazu pomija klej, a pliki nie zawierają mocowań ściennych.

Po zmianach odtwórz miniatury przez `node seo/scienne.cjs` i strony przez `python make_seo.py`. Opisy są w sekcji `[scienne]` pliku `seo/projekty.txt`. Test `python test_scienne.py` z Node.js i Shapely sprawdza 80 złożeń, porównując warstwy podglądu z wyeksportowanymi ścieżkami po symulacji rzazu. Nie ocenia odporności sklejki na pękanie ani nośności mocowania.

## Akcesoria dla zwierząt

Kategoria `?kategoria=zwierzeta` zawiera 15 modeli w `generatory/zwierzeta/akcesoria.js`. Stojaki liczą otwór z łącznym luzem na średnicy. Przyjęto minimalne oparcie rantu 4 mm na stronę, odstęp między rantami 4 mm oraz zapas pod dnem 5 mm. To ograniczenia projektu do sprawdzenia na próbce. Imię i telefon są widoczne na grawerze w SVG i na PNG. Generator pomija je w metadanych i historii ustawień.

Po zmianie modeli uruchom `node seo/zwierzeta.cjs`. Sekcję `[zwierzeta]` w `seo/projekty.txt` przetwarza `python make_seo.py`. Test `python test_zwierzeta.py` z Node.js i Shapely weryfikuje 60 rozkrojów, wymiary, kolizje i styki płyt, położenie graweru oraz odrzucanie niepasujących misek. Projekty wymagają fizycznej próby montażu, wytrzymałości i dopasowania do zwierzęcia. Zabawy prowadź wyłącznie pod nadzorem.

## Zainteresowanie portalem

Licznik na stronie nadal pokazuje wspólną sumę. `visits.js` przekazuje tylko ścieżkę kanoniczną albo identyfikator kategorii, rodzaj zdarzenia i grupę źródła odwiedzin. Automatyczne przeglądarki wykrywane w skrypcie wykonują tylko odczyt. Przy eksporcie nowego typu pliku po uruchomieniu pobierania wywołaj `window.ffExport?.(extension)` z samym rozszerzeniem. Statystyki obejmują rozpoczęcia pobrań, także PNG, a nie potwierdzenia zapisu. Blokady skryptów, brak obsługi cookies, boty i testy ręczne mogą zmienić wyniki. Odwiedziny nie są unikalnymi osobami.

PHP zapisuje w tej samej bazie SQLite dzienne sumy według czasu polskiego. Przy nowej wizycie usuwa agregaty starsze niż 180 dni. W tabelach statystyk nie zapisuje IP, identyfikatorów użytkowników, parametrów projektów, nazw plików, pełnych referrerów ani treści formularzy. Logi hostingu są osobne. Zbiorcze źródło Google nie zastępuje Search Console.

Raport jest dostępny po POST na `/generatory/statystyki.php` z prywatnego pliku dostępu spoza repozytorium. Nie umieszczaj klucza w URL, w repozytorium ani na serwerze publicznym. Przy zmianie klucza wygeneruj losowe 32 bajty zapisane szesnastkowo, wymień w PHP skrót SHA-256 tego tekstu i podmień klucz w prywatnym pliku. Zmiana unieważnia stare kopie. Opcje raportu to 7, 28 lub 90 dni. Porównanie wymaga dwóch pełnych okresów. GET na `visits.php` odczytuje licznik bez rejestracji odsłony.

Test integracyjny `python test_metrics.py` używa osobnej tymczasowej bazy, PHP z PDO SQLite (ścieżka w zmiennej PHP) i Playwright z Chromium. Sprawdza zachowanie istniejącej sumy, dostęp do raportu, pomijanie automatycznych wizyt i eksport SVG, PNG oraz STL.
