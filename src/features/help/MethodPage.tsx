export function MethodPage() {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-6">O metodzie</h1>

      <div className="space-y-6 text-sm text-gray-700">
        <section aria-labelledby="origin-heading">
          <h2 id="origin-heading" className="font-semibold text-gray-900 mb-2">Skąd wzięły się pytania</h2>
          <p>
            Wszystkie pytania są <strong>oryginalnymi szkicami</strong> (original_draft) przygotowanymi na potrzeby
            tej aplikacji. Nie są skopiowane ani bliskiej parafrazy z chronionych instrumentów diagnostycznych.
          </p>
          <p className="mt-2">
            Zestaw <strong>nie jest standaryzowany, zwalidowany klinicznie ani zaakceptowany przez klinicystę</strong>.
            reviewStatus wszystkich pytań to: pending.
          </p>
        </section>

        <section aria-labelledby="modules-heading">
          <h2 id="modules-heading" className="font-semibold text-gray-900 mb-2">Pięć obszarów</h2>
          <table className="w-full border-collapse text-xs" aria-label="Obszary i okresy odniesienia">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-2 pr-4 font-semibold text-gray-900">Obszar</th>
                <th className="text-left py-2 font-semibold text-gray-900">Okres odniesienia</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['M1 — Uwaga i organizacja', 'Ostatnie 6 miesięcy'],
                ['M2 — Relacje, przewidywalność i bodźce', 'Ostatnie 6 miesięcy'],
                ['M3 — Reakcje na trudne doświadczenia', 'Ostatni miesiąc'],
                ['M4 — Natrętne myśli i powtarzane czynności', 'Ostatni miesiąc'],
                ['M5 — Nastrój i zamartwianie', 'Ostatnie 2 tygodnie'],
              ].map(([area, period]) => (
                <tr key={area} className="border-b border-gray-100">
                  <td className="py-2 pr-4 text-gray-800">{area}</td>
                  <td className="py-2 text-gray-600">{period}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-gray-500 mt-2">
            Okresy są decyzjami projektowymi podlegającymi ocenie specjalisty, nie twierdzeniem o walidacji.
          </p>
        </section>

        <section aria-labelledby="scoring-heading">
          <h2 id="scoring-heading" className="font-semibold text-gray-900 mb-2">Skala odpowiedzi</h2>
          <p>
            Pytania z punktami używają skali 0–3: 0 = nigdy lub prawie nigdy, 1 = czasami, 2 = często, 3 = bardzo często.
          </p>
          <p className="mt-2">
            Raport pokazuje, ile odpowiedzi „często" lub „bardzo często" zaznaczono w danym obszarze.
            Liczniki te <strong>nie są wskaźnikami nasilenia klinicznego</strong> i nie należy ich porównywać między obszarami.
          </p>
        </section>

        <section aria-labelledby="limits-heading">
          <h2 id="limits-heading" className="font-semibold text-gray-900 mb-2">Czego ten formularz nie robi</h2>
          <ul className="space-y-1">
            <li>✗ Nie diagnozuje żadnych zaburzeń ani chorób</li>
            <li>✗ Nie ocenia ryzyka, nie podaje procentów</li>
            <li>✗ Nie określa przyczynowości ani „zaburzenia pierwotnego"</li>
            <li>✗ Nie wyklucza ani nie potwierdza ADHD, ASD, PTSD, OCD ani żadnego innego rozpoznania</li>
            <li>✗ Nie zastępuje rozmowy ze specjalistą</li>
          </ul>
        </section>

        <section aria-labelledby="sources-heading">
          <h2 id="sources-heading" className="font-semibold text-gray-900 mb-2">Źródła i weryfikacja</h2>
          <p>
            NICE NG87, CG142 i materiały o narzędziach są zapisane jako źródła do niezależnego przeglądu;
            ich aktualności ani praw do użycia nie potwierdzono w tym prototypie. Żadne pytanie nie powiela
            znanych pozycji instrumentów. Szczegółowy status źródeł — zob. docs/sources.md.
          </p>
        </section>

        <section aria-labelledby="review-heading">
          <h2 id="review-heading" className="font-semibold text-gray-900 mb-2">Status przeglądu</h2>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
            <p className="text-amber-800">
              <strong>Przegląd kliniczny i prawny nie zostały przeprowadzone.</strong>
              Są osobnymi warunkami publicznego uruchomienia. Aplikacja jest przeznaczona do lokalnego przeglądu
              i testów, nie do użytku publicznego ani klinicznego.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}
