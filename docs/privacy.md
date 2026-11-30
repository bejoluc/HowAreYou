# Prywatność i przepływ danych

## Przepływ w MVP

Odpowiedzi wpisywane w formularzu pozostają w stanie React w pamięci bieżącej karty. Przy domyślnym ustawieniu nie są zapisywane na dysku. Odświeżenie lub zamknięcie karty usuwa stan formularza.

Jeśli użytkownik włączy „Zachowaj postęp w tej karcie”, pełny szkic sesji jest zapisywany w `sessionStorage`. Aplikacja waliduje JSON i wersje przy odczycie, sprawdza TTL 24 godziny przy wznowieniu i co minutę podczas aktywnej sesji. Po błędzie odczytu lub zapisu odpowiedzi pozostają w RAM, a aplikacja wyświetla komunikat. Przeglądarka może odtworzyć sesję; zamknięcie karty nie jest bezwzględną gwarancją usunięcia.

Raport jest wyliczany lokalnie z sesji. Nie trafia do URL, historii routingu, localStorage, IndexedDB, cookies, logów aplikacji, analityki, reklam, session replay ani modeli AI. Aplikacja nie wykonuje wywołań API. Przeglądarka pobiera standardowe pliki statyczne aplikacji, a host może przetwarzać techniczne dane połączenia, np. IP. Nie obiecujemy 100% anonimowości.

Drukowanie i „Zapisz jako PDF” korzystają z okna drukowania przeglądarki. Kopia PDF pobrana przez użytkownika znajduje się poza kontrolą aplikacji i nie jest usuwana przez „Usuń moje odpowiedzi”.

## Zabezpieczenia techniczne

- Brak `dangerouslySetInnerHTML`, `eval`, zdalnie wykonywanych reguł i service workera.
- CSP i nagłówki dla statycznego hostingu: `public/_headers` (w tym `frame-ancestors`, `Referrer-Policy`, `X-Content-Type-Options`). Vite dev ma osobne, łagodniejsze zachowanie HMR.
- `index.html` ustawia `noindex, nofollow`; to ogranicza indeksowanie, ale nie jest kontrolą dostępu.
- `sessionStorage` jest dostępny skryptom tej samej strony, nie jest szyfrowany i nie chroni przed XSS.
- Testy i przykładowe scenariusze używają danych syntetycznych. Błędy nie powinny logować snapshotów odpowiedzi.

## Retencja i usuwanie

Szkic w `sessionStorage` ma TTL 24 godziny od ostatniego zapisu. Przy usuwaniu aplikacja czyści stan React i klucz szkicu. Brak opt-in oznacza brak trwałego szkicu, ale nie usuwa ewentualnego PDF zapisanego lokalnie przez użytkownika.

## Przed publicznym uruchomieniem

Ta dokumentacja nie stanowi oceny zgodności z RODO. Trzeba ustalić administratora danych, cele i podstawy z art. 6 oraz przesłanki z art. 9, retencję, usuwanie kopii zapasowych, odbiorców i podmioty przetwarzające. Należy ocenić rzeczywiste przeznaczenie produktu wobec MDR oraz sprawdzić wszystkie zasoby zewnętrzne.

## Późniejsza funkcja kont

Utworzenie konta ani logowanie nie wysyłają wcześniejszych odpowiedzi. Raport można wysłać dopiero po osobnej informacji i jawnej zgodzie. MVP nie ma implementacji kont ani repozytorium wyników. Przyszła baza musi egzekwować właściciela po stronie RLS z `auth.uid()`, nie ufać identyfikatorowi z klienta, blokować anon, zapewniać eksport i usuwanie oraz zapisywać tylko minimalny raport, chyba że zostanie uzasadniony inny zakres.
