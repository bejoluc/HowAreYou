export function PrivacyPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Prywatność i dane</h1>

      <div className="space-y-6 text-sm text-gray-700">
        <section aria-labelledby="storage-heading">
          <h2 id="storage-heading" className="font-semibold text-gray-900 mb-2">Gdzie przechowywane są odpowiedzi</h2>
          <p>
            Domyślnie odpowiedzi są przechowywane <strong>wyłącznie w pamięci RAM bieżącej karty przeglądarki</strong>.
            Odświeżenie strony lub zamknięcie karty powoduje ich utratę.
          </p>
          <p className="mt-2">
            Jeśli wybierzesz opcjonalne przechowywanie postępu, dane są zapisywane w <strong>sessionStorage</strong>
            przeglądarki na maksymalnie 24 godziny.
          </p>
          <p className="mt-2 font-medium text-gray-800">
            sessionStorage nie jest szyfrowany. Jest dostępny dla skryptów załadowanych na tej samej stronie.
            Nie traktuj go jako bezpiecznego miejsca.
          </p>
          <p className="mt-2">
            Przeglądarka może odtwarzać sesję — nie jest to gwarancja bezwzględnego usunięcia danych przy zamknięciu karty.
          </p>
        </section>

        <section aria-labelledby="no-send-heading">
          <h2 id="no-send-heading" className="font-semibold text-gray-900 mb-2">Czego nie robimy</h2>
          <ul className="space-y-1">
            <li>✗ Nie wysyłamy odpowiedzi na żaden serwer</li>
            <li>✗ Nie używamy analityki, session replay ani reklam</li>
            <li>✗ Nie używamy zdalnych fontów ani skryptów śledzących</li>
            <li>✗ Nie zapisujemy danych w localStorage, IndexedDB ani cookies</li>
            <li>✗ Nie wstawiamy danych do URL ani historii routera</li>
            <li>✗ Nie wysyłamy danych do modeli AI</li>
          </ul>
        </section>

        <section aria-labelledby="host-heading">
          <h2 id="host-heading" className="font-semibold text-gray-900 mb-2">Co może widzieć host</h2>
          <p>
            Serwer hostujący aplikację może przetwarzać techniczne dane połączenia, takie jak adresy IP.
            Nie obiecujemy 100% anonimowości.
          </p>
        </section>

        <section aria-labelledby="delete-heading">
          <h2 id="delete-heading" className="font-semibold text-gray-900 mb-2">Usunięcie danych</h2>
          <p>
            W każdej chwili możesz kliknąć „Usuń moje odpowiedzi" w formularzu lub raporcie.
            Spowoduje to wyczyszczenie pamięci RAM i usuniecie draftu z sessionStorage.
          </p>
          <p className="mt-2">
            Usunięcie nie obejmuje PDF już pobranego przez użytkownika.
          </p>
        </section>

        <section aria-labelledby="gdpr-heading">
          <h2 id="gdpr-heading" className="font-semibold text-gray-900 mb-2">RODO — uwagi</h2>
          <p>
            Ta wersja aplikacji działa lokalnie i nie przetwarza danych osobowych na serwerze.
            Przed publicznym uruchomieniem konieczne jest ustalenie administratora danych, podstaw prawnych
            (art. 6 i art. 9 RODO), retencji, usuwania kopii i podmiotów przetwarzających.
          </p>
          <p className="mt-2 text-gray-500 italic">
            Samo istnienie tej strony nie oznacza zgodności z RODO.
          </p>
        </section>
      </div>
    </div>
  )
}
