import { Link } from 'react-router'

const MODULES = [
  { icon: '🧠', title: 'Uwaga i organizacja', desc: 'Utrzymanie skupienia, planowanie, impulsywność' },
  { icon: '🤝', title: 'Relacje i bodźce', desc: 'Sytuacje społeczne, rutyna, reakcje sensoryczne' },
  { icon: '💫', title: 'Reakcje na trudne doświadczenia', desc: 'Powracające wspomnienia, unikanie, pobudzenie' },
  { icon: '🔄', title: 'Natrętne myśli i czynności', desc: 'Niechciane myśli, powtarzanie, potrzeba pewności' },
  { icon: '🌤', title: 'Nastrój i zamartwianie', desc: 'Samopoczucie, energia, niepokój, obawy' },
]

export function LandingPage() {
  return (
    <div className="max-w-3xl mx-auto px-4 py-8 sm:py-12">
      {/* Hero */}
      <section aria-labelledby="hero-heading" className="text-center mb-10">
        <h1
          id="hero-heading"
          className="text-3xl sm:text-4xl font-bold text-gray-900 mb-4 leading-tight"
        >
          Mapa trudności
        </h1>
        <p className="text-lg text-gray-700 mb-2 max-w-xl mx-auto">
          Autorski kwestionariusz samoobserwacji, który pomaga uporządkować to, co obserwujesz u siebie,
          i przygotować się do rozmowy ze specjalistą.
        </p>
        <p className="text-sm text-gray-500 mb-6">
          Aplikacja przeznaczona dla osób pełnoletnich (18+). Nie jest narzędziem diagnostycznym.
        </p>

        <Link
          to="/onboarding"
          className="inline-block bg-teal-700 text-white font-semibold px-8 py-4 rounded-lg text-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 transition-colors min-h-[44px]"
        >
          Uporządkuj swoje trudności
        </Link>
      </section>

      {/* Co zawiera */}
      <section aria-labelledby="modules-heading" className="mb-10">
        <h2 id="modules-heading" className="text-xl font-semibold text-gray-800 mb-4 text-center">
          Pięć obszarów obserwacji
        </h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" role="list">
          {MODULES.map((m, i) => (
            <li key={i} className="bg-white border border-gray-200 rounded-lg p-4 flex gap-3 items-start">
              <span aria-hidden="true" className="text-2xl flex-shrink-0">{m.icon}</span>
              <div>
                <p className="font-medium text-gray-900 text-sm">{m.title}</p>
                <p className="text-xs text-gray-600 mt-0.5">{m.desc}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      {/* Jak to działa */}
      <section aria-labelledby="how-heading" className="mb-10 bg-teal-50 rounded-xl p-6">
        <h2 id="how-heading" className="text-lg font-semibold text-gray-800 mb-3">
          Jak to działa
        </h2>
        <ul className="space-y-2 text-sm text-gray-700">
          <li className="flex gap-2">
            <span aria-hidden="true" className="text-teal-700 font-bold">1.</span>
            Odpowiadasz na pytania w pięciu obszarach — jedno pytanie na ekranie.
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true" className="text-teal-700 font-bold">2.</span>
            Możesz pominąć pytania lub całe moduły i wrócić do nich później.
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true" className="text-teal-700 font-bold">3.</span>
            Raport z opisem obszarów, powiązań i tematów do rozmowy ze specjalistą.
          </li>
          <li className="flex gap-2">
            <span aria-hidden="true" className="text-teal-700 font-bold">4.</span>
            Bez konta, bez wysyłania danych — wszystko działa lokalnie w Twojej przeglądarce.
          </li>
        </ul>
      </section>

      {/* Disclaimer */}
      <section aria-label="Ważna informacja">
        <div className="border border-gray-200 rounded-lg p-4 text-sm text-gray-600">
          <p className="font-medium text-gray-800 mb-1">Ważne</p>
          <p>
            To autorski kwestionariusz samoobserwacji w wersji prototypowej, bez walidacji klinicznej.
            Nie jest narzędziem diagnostycznym i nie zastępuje oceny specjalisty.
            Nie podaje diagnoz, procentów ryzyka ani przyczyn trudności.
          </p>
        </div>
      </section>
    </div>
  )
}
