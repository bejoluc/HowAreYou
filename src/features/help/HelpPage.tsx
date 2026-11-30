import { useState } from 'react'

export function HelpPage() {
  const [country, setCountry] = useState('')

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">Pomoc i wsparcie</h1>

      {/* Ważna informacja */}
      <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 mb-6" role="alert">
        <p className="font-semibold text-amber-900 mb-2">Ważne</p>
        <p className="text-sm text-amber-800">
          Ta aplikacja <strong>nie jest monitorowana</strong> i <strong>nie służy ratownictwu</strong>.
          Nie można przez nią uzyskać natychmiastowej pomocy w sytuacji kryzysowej.
        </p>
      </div>

      <label htmlFor="help-country" className="mb-6 block text-sm font-medium text-gray-800">
        Wybierz kraj, którego zasobów szukasz
        <select id="help-country" value={country} onChange={(event) => setCountry(event.target.value)} className="mt-2 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3">
          <option value="">Nie wybieram kraju</option>
          <option value="pl">Polska</option>
          <option value="other">Inny kraj</option>
        </select>
      </label>

      {/* Bezpośrednie zagrożenie */}
      <section aria-labelledby="emergency-heading" className="mb-6 border border-red-200 rounded-xl p-5 bg-red-50">
        <h2 id="emergency-heading" className="font-semibold text-red-900 mb-3">
          Gdy życie jest zagrożone
        </h2>
        <p className="text-sm text-red-800 mb-3">
          W przypadku bezpośredniego zagrożenia życia — własnego lub innej osoby — skontaktuj się natychmiast z lokalnym numerem alarmowym.
        </p>
        {!country && <p className="text-sm text-red-700">Wybierz kraj powyżej, aby zobaczyć zasoby zweryfikowane dla tego miejsca. Aplikacja nie ustala kraju na podstawie języka.</p>}
        {country === 'other' && <p className="text-sm text-red-700">Dla wybranego kraju nie podano tutaj zweryfikowanego numeru. Skorzystaj z lokalnego numeru alarmowego.</p>}
        {country === 'pl' && (
          <>
            <div className="flex gap-3 items-center">
              <a
                href="tel:112"
                className="bg-red-700 text-white font-bold px-6 py-3 rounded-lg text-lg hover:bg-red-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 min-h-[44px] inline-flex items-center"
                aria-label="Zadzwoń na numer alarmowy 112"
              >
                112
              </a>
              <span className="text-sm text-red-700">Numer alarmowy (Polska)</span>
            </div>
            <p className="text-xs text-red-600 mt-2">
              Źródło:{' '}
              <a href="https://www.gov.pl/web/numer-alarmowy-112" target="_blank" rel="noopener noreferrer" className="underline">
                gov.pl/web/numer-alarmowy-112
              </a>
            </p>
          </>
        )}
      </section>

      {/* Telefon zaufania */}
      {country === 'pl' && <section aria-labelledby="helpline-heading" className="mb-6 border border-gray-200 rounded-xl p-5">
        <h2 id="helpline-heading" className="font-semibold text-gray-900 mb-3">
          Telefon zaufania (Polska)
        </h2>
        <p className="text-sm text-gray-700 mb-3">
          Olsztyńskie Stowarzyszenie Pomocy Telefonicznej:{' '}
          <a
            href="tel:+48895270000"
            className="font-semibold text-teal-700 hover:underline"
          >
            +48 89 527 00 00
          </a>
        </p>
        <p className="text-sm text-gray-700 mb-2">
          Strona:{' '}
          <a
            href="http://telefonzaufania.org"
            target="_blank"
            rel="noopener noreferrer"
            className="text-teal-700 hover:underline"
          >
            telefonzaufania.org
          </a>
        </p>
        <p className="text-xs text-gray-500">
          Data weryfikacji wskazana w specyfikacji: 2026-11-28. Przed publicznym uruchomieniem aplikacji należy niezależnie zweryfikować
          dostępność i aktualne godziny działania. Kraj wybiera użytkownik; aplikacja nie wnioskuje go z języka.
        </p>
      </section>}

      {/* Gdy szukasz specjalisty */}
      <section aria-labelledby="specialist-heading" className="mb-6">
        <h2 id="specialist-heading" className="font-semibold text-gray-900 mb-3">
          Gdy szukasz specjalisty
        </h2>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>Psychiatra, psycholog lub psychoterapeuta — możesz zapytać lekarza pierwszego kontaktu o skierowanie.</li>
          <li>Raport z tego kwestionariusza może być pomocnym materiałem do rozmowy.</li>
          <li>Formularz nie pomaga wybrać specjalisty ani nie zawiera rekomendacji placówek.</li>
        </ul>
      </section>

      {/* Pytania o aplikację */}
      <section aria-labelledby="app-help-heading">
        <h2 id="app-help-heading" className="font-semibold text-gray-900 mb-3">
          Pytania o aplikację
        </h2>
        <ul className="space-y-2 text-sm text-gray-700">
          <li>
            <a href="/method" className="text-teal-800 underline underline-offset-2">O metodzie</a> — skąd wzięły się pytania, jak działa raport.
          </li>
          <li>
            <a href="/privacy" className="text-teal-800 underline underline-offset-2">Prywatność</a> — jak przechowywane są dane.
          </li>
        </ul>
      </section>
    </div>
  )
}
