# Gotowość do wydania

## Gotowość techniczna: lokalny przegląd

Zakres przeznaczony do lokalnego uruchomienia obejmuje anonimowy formularz, etap kontekstu, opisowy raport, lokalny druk/PDF, stronę metody i prywatności oraz pomoc. Odpowiedzi są lokalne; opt-in do `sessionStorage` jest wyłączony domyślnie. Build ma być odtwarzalny z lockfile’em i kontrolowany przez CI.

## Kontrole wykonane lokalnie — 2026-11-29

- `npm run ci`: typecheck, lint, 60 testów jednostkowych i build zakończone powodzeniem.
- `npm run test:coverage`: 60/60 testów; 90,63% pokrycia gałęzi łącznie, 90,06% w silniku raportu i 100% w logice kompletności.
- `npm run test:e2e -- --reporter=line`: 34/34 testy w Chromium desktop i profilu Mobile Chrome. Sprawdzono przepływ wszystkich 50 pozycji, kontekst, prywatność i wznowienie szkicu, brak poziomego przewijania przy 360/390/768/1440 px oraz Axe na sześciu trasach.
- Build produkcyjny Vite: główny JS 78,95 KiB gzip, lazy chunk raportu 46,90 KiB gzip, łącznie 125,85 KiB gzip; CSS 3,87 KiB gzip.
- Lighthouse 13.6.0, lokalny podgląd produkcyjnego builda (`http://127.0.0.1:4173/`), Chromium 159.0.8154.6, symulowane profile mobilny i desktopowy. Mobile: Performance 91, Accessibility 100, Best Practices 100, SEO 63; LCP/FCP 768 ms, TBT 387 ms, CLS 0. Desktop: Performance 100, Accessibility 100, Best Practices 100, SEO 63; LCP/FCP 231 ms, TBT 0 ms, CLS 0.

Lighthouse nie mierzył wdrożonego hostingu ani danych terenowych. Wynik SEO 63 jest oczekiwany dla prototypu: strona ma `noindex, nofollow`, nagłówek `X-Robots-Tag` i `robots.txt` blokujący indeksowanie. Nie należy usuwać tych ograniczeń, aby podnieść wynik SEO przed decyzją o publicznym uruchomieniu. Wyniki wydajności są pojedynczym lokalnym pomiarem laboratoryjnym i mogą się wahać.

## Wymagane przed publikacją

- Niezależny przegląd kliniczny całej treści, okresów, reguł i tekstów raportu.
- Ocena prawna rzeczywistego przeznaczenia i funkcji wobec MDR; sam disclaimer nie rozstrzyga kwalifikacji.
- Ocena RODO: administrator, cele, podstawy art. 6 i przesłanki art. 9, retencja, kopie, hosting i podmioty przetwarzające.
- Niezależna weryfikacja praw użycia i konkretnych wersji językowych, jeżeli dodane zostaną standaryzowane narzędzia.
- Ponowna weryfikacja numeru 112 i lokalnych zasobów pomocy; wybór kraju nie może wynikać wyłącznie z języka.
- Pełny audyt dostępności WCAG 2.2 AA, bezpieczeństwa CSP/hostingu, prywatności DOM/storage/logów i wydruku.
- Testy wdrożeniowe właściwe dla docelowego hostingu oraz decyzja o retencji i procedurze reagowania na incydenty.

Żaden z tych przeglądów nie został oznaczony jako zakończony przez ten prototyp. Aplikacja nie jest gotowa do publicznej diagnostyki ani do deklarowania skuteczności klinicznej.

## Etap kont — poza MVP

Najpierw zaprojektować jawny zapis raportu po zalogowaniu, bez automatycznego transferu wcześniejszych odpowiedzi. Przed implementacją należy określić minimalny payload, wersję zgody, retencję, eksport i usuwanie. Następnie wdrożyć Supabase Auth i PostgreSQL z RLS oraz testami izolacji dwóch użytkowników i odmowy dla anon. Nie tworzyć projektu chmurowego, migracji ani kluczy w tym MVP.
