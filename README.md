# Moje Inwestycje — przygotowanie do Google Play

Aplikacja PWA/Android oparta na Supabase Auth i PostgreSQL. Obecny build jest nadal wydaniem przedpremierowym; nie jest podpisanym wydaniem produkcyjnym ani gotowym pakietem do Google Play.

## Funkcje dostępne w kodzie
- Rejestracja i logowanie e-mail/hasło przez Supabase.
- Odzyskiwanie hasła przez e-mail.
- Prywatne dane użytkownika zabezpieczone RLS.
- Ręczne transakcje: kupno, sprzedaż, wpłata, wypłata, dywidenda.
- Jeden portfel w FREE; dodatkowe portfele po aktywacji PRO.
- Cele oszczędnościowe.
- Ręczne ceny aktywów, średni koszt pozycji, orientacyjna wartość portfela i wynik; niepełna wycena jest sygnalizowana zamiast prezentowania fałszywej sumy.
- Akademia inwestowania.
- Eksport CSV; import CSV w PRO.
- Raport do wydruku / „Zapisz jako PDF” w przeglądarce.
- Symulacja scenariuszy i raport miesięczny PRO (funkcje po stronie bazy).
- PWA z manifestem, ikoną i pamięcią offline.

## Plany
- FREE: jeden portfel, ręczne operacje, cele, edukacja, podstawowa ewidencja i ręczne wyceny.
- PRO: wiele portfeli, symulacje, raporty miesięczne, import CSV i eksport raportu do PDF.
- Cena docelowa: 9,99 zł/miesiąc lub 79,99 zł/rok.
- Płatności nie są aktywne. Dla Androida sprzedawanego w Google Play PRO wymaga integracji Google Play Billing (z uwzględnieniem ewentualnych wyjątków programu).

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
- GitHub Actions: dwa niezależne buildy Android debug APK zakończone sukcesem.
- Logowanie i wysyłka potwierdzeń e-mail — właściciel aplikacji potwierdził działanie po konfiguracji Brevo SMTP.
- Dodano serwerową funkcję usuwania własnego konta (weryfikacja tokenu, bez przyjmowania ID użytkownika od klienta) oraz ekran w aplikacji i publiczną stronę; pełny test usunięcia na osobnym koncie pozostaje do wykonania.
- PR #1: poprawa obliczania wartości i wyniku portfela; walidacja CI dla pierwszego commita PR zakończyła się sukcesem.
- Advisor Supabase: pozostało ostrzeżenie o wyłączonej ochronie przed wyciekłymi hasłami.

## Artefakt Android dla testerów
Najnowszy potwierdzony plik APK jest dostępny w GitHub Actions:
https://github.com/krystianziemczuk-hub/Moje-Inwestycje/actions/runs/52094311115
W szczegółach przebiegu otwórz sekcję Artifacts i pobierz „MojeInwestycje-Android-debug”.
Jest to debug APK do wstępnych testów, nie podpisany release do Google Play. Sam sukces kompilacji nie zastępuje testu instalacji i działania na fizycznym telefonie.

## Rzeczy wymagające dalszej pracy przed Google Play
1. W Supabase Auth włączyć Leaked Password Protection.
2. Przetestować pełny proces usuwania konta na osobnym koncie testowym oraz wszystkie przepływy: rejestracja, potwierdzenie e-mail, reset hasła, transakcje, wyceny, portfele, import i eksport.
3. Wdrożyć Google Play Billing dla Androida i serwerową weryfikację zakupów/subskrypcji. Dla wersji web można osobno rozważyć operatora płatności.
4. Dokończyć panel administratora i bezpieczne zarządzanie rolami.
5. Uzupełnić pełny eksport danych osobowych i przygotować politykę prywatności oraz regulamin z prawdziwymi danymi operatora.
6. Skonfigurować dostawcę cen rynkowych, limity API i znaczniki czasu aktualizacji; obecne wyceny są ręczne.
7. Dodać testy automatyczne przepływów użytkownika, monitorowanie błędów i procedurę kopii zapasowych / odtwarzania.
8. Przygotować podpisany Android App Bundle (AAB), target API 37 (Capacitor 9) lub wyższy, materiały sklepu i deklaracje Play Console; przetestować instalację na rzeczywistych telefonach.

Szczegółowy audyt i checklista: [docs/GOOGLE-PLAY-CHECKLIST-PL.md](docs/GOOGLE-PLAY-CHECKLIST-PL.md). Strona usuwania konta: [delete-account.html](delete-account.html).

## Ważne
Nie dodawaj klucza secret/service_role do plików frontendu. Klucz publishable w `config.js` jest przeznaczony do klienta i musi być chroniony politykami RLS. Nie traktuj symulacji jako prognozy ani gwarancji zysku.
