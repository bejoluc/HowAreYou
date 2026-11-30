# Architektura

## Granice MVP

Całość działa w przeglądarce jako statyczna aplikacja React + TypeScript + Vite. Nie ma backendu, logowania, analityki, zewnętrznych fontów, LLM ani wysyłania odpowiedzi. UI jest po polsku i przeznaczone dla osób 18+.

## Podział odpowiedzialności

- `src/content/`: wersjonowane pytania, okresy odniesienia i odpowiedzi; wszystkie pozycje mają `sourceType: original_draft` i `reviewStatus: pending`.
- `src/domain/`: schematy Zod, modele, reducer sesji, kompletność obszarów oraz deterministyczne reguły A–I. Silnik raportu nie korzysta z zegara, sieci ani losowości; ID i czas raportu przekazuje UI.
- `src/features/`: landing, onboarding, kwestionariusz, osobny etap kontekstu, raport i pomoc.
- `src/infrastructure/`: opt-in `sessionStorage` z TTL oraz eksport przez `window.print()`.
- `src/components/`: układ i postęp formularza.
- `src/tests/`, `tests/e2e/`: testy domeny, pamięci sesji i przepływu w przeglądarce.

## Modele i wersjonowanie

Definicja pytań i sesja mają osobne `schemaVersion`, `questionnaireVersion`, `rulesVersion` oraz `reportTemplateVersion`. Draft przed wznowieniem jest walidowany schematem Zod, sprawdzany pod kątem TTL i zgodności wszystkich wersji. Stare szkice nie są po cichu przeliczane nowymi regułami. ID pytań są tekstowe i nie zależą od indeksu w tablicy.

`AssessmentSession` przechowuje odpowiedzi, stan pozycji (`pending`, `answered`, `skipped`, `not_shown`), listę pominiętych modułów i kontekst uzupełniający. Odpowiedź `0`, brak odpowiedzi, `Nie wiem`, `Nie dotyczy` i pominięcie pozostają odrębnymi stanami. Kompletność jest regułą techniczną `ceil(0.8 × liczba pytań częstotliwościowych)` i nie jest progiem klinicznym.

Raport jest tworzony z wersji sesji, treści i reguł, nie z odpowiedzi w URL. Zmiana odpowiedzi przebudowuje raport. Warunkowy okres trudnego doświadczenia jest widoczny tylko po wyrażeniu zgody w M3CTX; zmiana odpowiedzi sterującej wymaga potwierdzenia i usuwa tę wartość.

## Pamięć sesji i eksport

Stan w RAM jest domyślny. Użytkownik może świadomie włączyć `sessionStorage`; zapis obejmuje szkic tylko w bieżącej karcie, jest sprawdzany co minutę i wygasa po 24 godzinach od ostatniego zapisu. Nie jest szyfrowany ani odporny na XSS. Błąd pamięci nie blokuje formularza. „Usuń moje odpowiedzi” czyści stan aplikacji i szkic; nie usuwa PDF zapisanego wcześniej przez użytkownika.

Raport drukuje przeglądarka. Nie ma serwerowego generowania PDF ani cache raportu. Statyczne nagłówki bezpieczeństwa są w `public/_headers`; konfiguracja dev nie udaje produkcyjnej CSP.

## Kontrakty przyszłych kont

Interfejsy `AuthProvider` i `ResultRepository` są zdefiniowane w `src/domain/models.ts`, ale nie mają implementacji i nie ma atrapy logowania. Zakładany przepływ kolejnego etapu:

1. Użytkownik widzi pełny raport i wybiera „Zapisz na koncie”.
2. Aplikacja przechodzi do logowania lub rejestracji, ale nie wysyła raportu.
3. Po powrocie osobno wyjaśnia zakres i cel zapisu oraz prosi o jawną decyzję.
4. Za zgodą zapisuje minimalny raport; anulowanie lub błąd logowania nie usuwa raportu z bieżącej karty.
5. Ponowna próba tego samego `reportId` jest idempotentna. Odczyt i usunięcie wymagają uwierzytelnienia.

### Proponowany backend: Supabase Auth + PostgreSQL

Tabela `assessments` powinna zawierać `id`, `user_id` powiązany z `auth.uid()`, `report_id`, minimalny raport, wersje treści/reguł/szablonu, czas utworzenia oraz wersję i czas zgody. Frontend nie może ufać `user_id` z JSON. Włącz RLS z politykami `USING` i `WITH CHECK` ograniczonymi do właściciela; anon nie ma dostępu. Klucz `service_role` nie może trafić do klienta. Zaprojektuj idempotencję, ochronę przed IDOR, eksport i usuwanie danych.

Domyślny zakres zapisu to raport bez surowych odpowiedzi. Przechowywanie pełnych odpowiedzi wymaga osobnej decyzji produktowej, celu i oceny prywatności. Testy przed wdrożeniem muszą sprawdzić odczyt, tworzenie, modyfikację i usuwanie dla dwóch użytkowników oraz odmowę dostępu dla anon.
