# Mapa trudności

Lokalny prototyp po polsku dla osób dorosłych. Pomaga zebrać samoobserwacje w pięciu obszarach i przygotować tematy do rozmowy ze specjalistą. Nie diagnozuje i nie jest standaryzowanym ani zwalidowanym narzędziem.

## Wymagania

- Node.js 22 LTS lub nowszy
- npm 10 lub nowszy
- Chromium do testów E2E

Projekt używa React 19, TypeScript w trybie strict, Vite 6, React Router, Zod, Vitest, Testing Library i Playwright. Zależności są przypięte lockfile’em.

## Uruchomienie lokalne

```bash
npm ci
npm run dev
```

Vite pokaże lokalny adres, zwykle `http://localhost:5173`. Odpowiedzi pozostają w karcie przeglądarki. Nie skonfigurowano API ani kont.

## Kontrole i build

```bash
npm run typecheck
npm run lint
npm run test
npm run test:coverage
npm run build
```

Build produkcyjny trafia do `dist/`. Aby obejrzeć go lokalnie:

```bash
npm run preview
```

## Testy przeglądarkowe

Po jednorazowym pobraniu Chromium:

```bash
npx playwright install chromium
npm run build
npm run test:e2e
```

Playwright uruchamia lokalny podgląd buildu i testuje Chromium na komputerze oraz emulowanym telefonie. Raport HTML zapisuje się w `playwright-report/`.

## Prywatność w prototypie

Domyślnie odpowiedzi są trzymane wyłącznie w RAM karty i znikają po odświeżeniu. Osobny wybór na ekranie startowym włącza zapis szkicu w `sessionStorage` z 24-godzinnym TTL. Dane nie są szyfrowane. Raport powstaje lokalnie; drukowanie lub zapis PDF odbywa się w przeglądarce.

Stały link „Potrzebuję pomocy” prowadzi do lokalnej strony z zasobami kryzysowymi dla Polski. Aplikacja nie jest monitorowana i nie zastępuje ratownictwa.

## Dokumentacja

- [Architektura i przygotowanie kontraktów kont](./docs/architecture.md)
- [Przegląd treści i reguł](./docs/content-review.md)
- [Źródła i status weryfikacji](./docs/sources.md)
- [Prywatność i przepływ danych](./docs/privacy.md)
- [Gotowość do wydania](./docs/release-readiness.md)

## Status

To lokalny prototyp do przeglądu. Wymagane przegląd kliniczny, ocena prawna i dalsza weryfikacja źródeł przed jakimkolwiek publicznym uruchomieniem.
