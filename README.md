# Moje Inwestycje — etap przygotowania wersji dla testerów

Aplikacja PWA oparta na Supabase Auth i PostgreSQL. Projekt jest przygotowywany do kontrolowanych testów; nie jest jeszcze wydaniem komercyjnym ani produkcyjnym.

## Funkcje dostępne w kodzie
- Rejestracja i logowanie e-mail/hasło przez Supabase.
- Odzyskiwanie hasła przez e-mail.
- Prywatne dane użytkownika zabezpieczone RLS.
- Ręczne transakcje: kupno, sprzedaż, wpłata, wypłata, dywidenda.
- Jeden portfel w FREE; dodatkowe portfele po aktywacji PRO.
- Cele oszczędnościowe.
- Ręczne ceny aktywów, średni koszt pozycji i orientacyjny wynik niezrealizowany.
- Akademia inwestowania.
- Eksport CSV; import CSV w PRO.
- Raport do wydruku / „Zapisz jako PDF” w przeglądarce.
- Symulacja scenariuszy i raport miesięczny PRO (funkcje po stronie bazy).
- PWA z manifestem, ikoną i pamięcią offline.

## Plany
- FREE: jeden portfel, ręczne operacje, cele, edukacja, podstawowa ewidencja i ręczne wyceny.
- PRO: wiele portfeli, symulacje, raporty miesięczne, import CSV i eksport raportu do PDF.
- Cena docelowa: 9,99 zł/miesiąc lub 79,99 zł/rok.
- Płatności nie są aktywne. Samo wyświetlenie ceny ani status profilu nie pobiera pieniędzy.

## Testy wykonane
- Parsowanie składni JavaScript aplikacji — OK.
- Weryfikacja manifestu PWA — OK.
- Kontrola unikalności identyfikatorów HTML — OK.
- Kontrola, czy selektory JS mają odpowiadające elementy HTML — OK.
- Kontrola zasobów pre-cache service workera i ikony — OK.
- Supabase: projekt ACTIVE_HEALTHY.
- Wszystkie 7 tabel publicznych ma RLS włączone.
- Polityki RLS ograniczone do roli authenticated; rekordy są ograniczane przez auth.uid().
- Przyznano wymagane SELECT/INSERT/UPDATE/DELETE dla authenticated zgodnie z politykami; anon nie otrzymuje dostępu do danych aplikacji.
- Test odczytu własnego profilu i portfela przez authenticated — OK.
- Test ograniczenia FREE do jednego portfela — zablokowany prawidłowo po stronie bazy.
- Test wywołania symulacji PRO na koncie FREE — zablokowany prawidłowo.
- GitHub Actions: dwa niezależne buildy Android APK zakończone sukcesem; artefakt „MojeInwestycje-Android-debug” został przesłany.
- Advisor Supabase: pozostało ostrzeżenie o wyłączonej ochronie przed wyciekłymi hasłami.

## Artefakt Android dla testerów
Najnowszy potwierdzony plik APK jest dostępny w GitHub Actions:
https://github.com/krystianziemczuk-hub/Moje-Inwestycje/actions/runs/52094311115
W szczegółach przebiegu otwórz sekcję Artifacts i pobierz „MojeInwestycje-Android-debug”.
Jest to debug APK do wstępnych testów, nie podpisany release do Google Play. Sam sukces kompilacji nie zastępuje testu instalacji i działania na fizycznym telefonie.

## Rzeczy wymagające dalszej pracy przed wydaniem dla szerszej grupy testerów
1. W Supabase Auth włączyć Leaked Password Protection i sprawdzić konfigurację e-mail / SMTP oraz redirect URL dla odzyskiwania hasła.
2. Uruchomić testy interaktywne na prawdziwych kontach testowych: rejestracja, potwierdzenie e-mail, logowanie, reset hasła, transakcje, wyceny, portfele, import i eksport.
3. Dodać i skonfigurować operatora płatności (np. Stripe): klucze testowe, webhook, checkout i portal klienta. Do tego czasu PRO należy aktywować wyłącznie w kontrolowanym środowisku testowym.
4. Dokończyć panel administratora i bezpieczne zarządzanie rolami.
5. Dodać bezpieczne usuwanie konta i pełny eksport danych osobowych.
6. Skonfigurować dostawcę cen rynkowych, limity API i znaczniki czasu aktualizacji; obecne wyceny są ręczne.
7. Dodać testy automatyczne przepływów użytkownika, monitorowanie błędów i procedurę kopii zapasowych / odtwarzania.
8. Przetestować instalację APK na rzeczywistych telefonach i sprawdzić działanie wszystkich kluczowych przepływów.

## Ważne
Nie dodawaj klucza secret/service_role do plików frontendu. Klucz publishable w `config.js` jest przeznaczony do klienta i musi być chroniony politykami RLS. Nie traktuj symulacji jako prognozy ani gwarancji zysku.
