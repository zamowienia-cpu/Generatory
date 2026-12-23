# Fajna Fabryka — generatory

Otwórz generatory/index.html w przeglądarce lub uruchom lokalnie `python -m http.server 3000` i przejdź do /generatory/. Do publikacji wystarczy katalog generatory w katalogu głównym strony. Projekt nie wymaga kompilacji.

Wymiary zewnętrzne w mm. W wariancie laserowym przyklej przód i tył na dnie, a krótsze ścianki umieść pomiędzy nimi. SVG zawiera 5 prostokątów w skali 1∶1, z odstępem 5 mm. Przed cięciem sprawdź skalę, pole robocze i kompensację rzazu. Wariant STL to otwarta bryła z dnem i ścianami o jednakowej grubości. Importuj w mm.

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
