# Google Play — lista przedpremierowa „Moje Inwestycje”

Stan audytu: 27.12.2026. Dokument roboczy; nie jest potwierdzeniem akceptacji przez Google.

## Potwierdzone w repozytorium / projekcie
- [x] Rejestracja i logowanie Supabase działają (potwierdzone przez właściciela aplikacji).
- [x] RLS włączone na wszystkich 7 tabelach publicznych.
- [x] Dane użytkowników są ograniczone politykami do auth.uid().
- [x] Ochrona FREE przed tworzeniem wielu portfeli działa po stronie bazy.
- [x] GitHub Actions waliduje składnię JS, elementy HTML, manifest i zasoby.
- [x] Android debug APK buduje się w GitHub Actions.
- [x] Dodano funkcję serwerową do samodzielnego usuwania konta, która weryfikuje JWT i usuwa tylko konto powiązane z tokenem.
- [x] Dodano ekran usuwania konta w aplikacji oraz publiczną stronę delete-account.html.
- [x] Poprawiono sposób liczenia wartości portfela: saldo gotówkowe + pozycje wycenione ręcznie; wynik nie jest pokazywany jako kompletny, gdy brakuje wycen lub ilości.
- [ ] Przetestować pełny proces usunięcia na osobnym koncie testowym. Nie testować na koncie właściciela.

## Blokery do zamknięcia przed publikacją
- [ ] Przygotować i opublikować kompletną politykę prywatności oraz regulamin; potrzebne są prawdziwe dane operatora i kontaktu.
- [ ] Uzupełnić w Play Console Data safety, deklarację funkcji finansowych i wymagane informacje dla użytkowników.
- [ ] Sprawdzić klasyfikację aplikacji jako narzędzia do śledzenia/zarządzania portfelem inwestycyjnym. Google wymaga deklaracji funkcji finansowych dla aplikacji publikowanych także w testach.
- [ ] Zweryfikować typ konta dewelopera Play Console. Wymogi Google wskazują organizację dla części aplikacji finansowych; klasyfikacja tej aplikacji wymaga potwierdzenia na podstawie faktycznych funkcji.
- [ ] W Androidzie wdrożyć Google Play Billing dla cyfrowych funkcji PRO. Stripe nie powinien być użyty jako metoda zakupu funkcji w aplikacji Play, chyba że spełniony jest konkretny wyjątek programu Google.
- [ ] Przygotować podpisany Android App Bundle (AAB), bezpiecznie skonfigurować klucz upload/release i sekrety CI. Obecny pipeline buduje wyłącznie debug APK.
- [ ] Potwierdzić targetSdk 37 (zgodnie z Capacitor 9) lub wyższy dla nowej aplikacji przesyłanej po 31.08.2026.
- [ ] Włączyć Supabase Leaked Password Protection.
- [ ] Przeprowadzić testy funkcjonalne i bezpieczeństwa: rejestracja, reset hasła, usuwanie konta, izolacja użytkowników, transakcje, CSV, wiele portfeli, PRO, offline, różne rozmiary ekranów.
- [ ] Skonfigurować monitoring błędów, kopie zapasowe i procedurę reagowania na incydenty.
- [ ] Przygotować ikonę, zrzuty ekranu, opis, kategorię, rating treści, adres strony usuwania konta i inne materiały sklepu.
- [ ] Jeśli aplikacja będzie dystrybuowana w EOG/Wielkiej Brytanii, złożyć prawidłową deklarację statusu sprzedawcy (trader/non-trader) w Play Console przed 01.02.2027.

## Weryfikacja zmian z tego audytu
- PR: https://github.com/krystianziemczuk-hub/Moje-Inwestycje/pull/1
- Commit: 645b30bc4dec029262b2e10b4c5e5f52d938a133 (poprawa wyceny)
- Commity kolejnych funkcji znajdują się na gałęzi PR.
- CI: GitHub Actions Validate, run 52145425902 — SUCCESS.

## Oficjalne wymagania Google
- Target API: https://developer.android.com/google/play/requirements/target-sdk
- Płatności: https://support.google.com/googleplay/android-developer/answer/9858738
- Usuwanie konta: https://support.google.com/googleplay/android-developer/answer/13327111
- Funkcje finansowe: https://support.google.com/googleplay/android-developer/answer/13849271
- Usługi finansowe: https://support.google.com/googleplay/android-developer/answer/9876821
