import { useState } from 'react'
import { Link } from 'react-router'

const MODULES = [
  {
    icon: '🧠',
    title: 'Uwaga i organizacja',
    desc: 'Skupienie, planowanie, rozpoczynanie zadań i impulsywność.',
  },
  {
    icon: '🧩',
    title: 'Relacje i bodźce',
    desc: 'Sytuacje społeczne, potrzeba przewidywalności i wrażliwość na bodźce.',
  },
  {
    icon: '🌿',
    title: 'Trudne doświadczenia',
    desc: 'Powracające wspomnienia, poczucie zagrożenia i regulacja emocji.',
  },
  {
    icon: '🔁',
    title: 'Natrętne myśli i czynności',
    desc: 'Niechciane myśli, powtarzane czynności i potrzeba pewności.',
  },
  {
    icon: '☀️',
    title: 'Nastrój i zamartwianie',
    desc: 'Samopoczucie, energia, napięcie i codzienne obawy.',
  },
]

const STEPS = [
  {
    number: '01',
    title: 'Zatrzymaj się na chwilę',
    desc: 'Odpowiadaj we własnym tempie, po jednym pytaniu.',
  },
  {
    number: '02',
    title: 'Wybierz to, co pasuje',
    desc: 'Możesz pominąć pytanie lub cały obszar i wrócić później.',
  },
  {
    number: '03',
    title: 'Zabierz ze sobą podsumowanie',
    desc: 'Raport zbiera Twoje obserwacje jako punkt wyjścia do rozmowy.',
  },
]

export function LandingPage() {
  const [activeModule, setActiveModule] = useState(0)
  const selectedModule = MODULES[activeModule] ?? MODULES[0]!

  return (
    <div className="landing-shell">
      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10 lg:py-14">
        <section
          aria-labelledby="hero-heading"
          className="landing-hero relative grid items-center gap-8 overflow-hidden rounded-[2rem] px-5 py-8 sm:px-9 sm:py-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:px-12 lg:py-12"
        >
          <div className="landing-hero-glow" aria-hidden="true" />
          <div className="landing-reveal relative z-10">
            <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-[#637154]/20 bg-white/70 px-3 py-1.5 text-xs font-semibold uppercase tracking-[0.12em] text-[#46533a]">
              <span className="h-2 w-2 rounded-full bg-[#71805d]" aria-hidden="true" />
              Przestrzeń do samoobserwacji
            </p>
            <h1
              id="hero-heading"
              className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-[#263121] sm:text-5xl lg:text-6xl"
            >
              Mapa trudności
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-[#45483c] sm:text-xl">
              Zbierz to, co zauważasz u siebie. Przygotuj spokojniejszy punkt wyjścia do rozmowy ze specjalistą.
            </p>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#5c5c50]">
              Autorski kwestionariusz samoobserwacji dla osób dorosłych. Nie stawia diagnozy i nie zastępuje oceny specjalisty.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Link
                to="/onboarding"
                className="landing-primary-cta inline-flex min-h-12 items-center justify-center rounded-xl bg-[#35452f] px-6 py-3 text-base font-semibold text-white shadow-lg shadow-[#35452f]/15 transition duration-200 hover:-translate-y-0.5 hover:bg-[#263121] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263121]"
              >
                Uporządkuj swoje trudności
                <span className="ml-2 text-lg" aria-hidden="true">→</span>
              </Link>
              <a
                href="#obszary"
                className="inline-flex min-h-12 items-center justify-center rounded-xl border border-[#59664b]/25 bg-white/60 px-5 py-3 text-sm font-semibold text-[#35452f] transition-colors hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263121]"
              >
                Poznaj obszary
              </a>
            </div>
            <p className="mt-4 text-xs text-[#606052]">Bez konta. Odpowiedzi pozostają w tej karcie przeglądarki.</p>
          </div>

          <div className="landing-reveal landing-reveal-later relative z-10 mx-auto w-full max-w-xl lg:max-w-none">
            <div className="landing-brand-card overflow-hidden rounded-[1.6rem] border border-white/70 p-3 shadow-2xl shadow-[#3d4630]/15 sm:p-4">
              <img
                src="/hay-logo.jpeg"
                alt="HAY — How Are You, miejsce edukacji i wspierania diagnozy"
                className="landing-wordmark block w-full rounded-[1.2rem]"
                fetchPriority="high"
              />
              <div className="grid grid-cols-3 divide-x divide-[#59664b]/15 px-1 pb-1 pt-3 text-center">
                <div className="px-2">
                  <p className="text-xl font-semibold text-[#35452f]">5</p>
                  <p className="text-[11px] leading-tight text-[#5c5c50] sm:text-xs">obszarów</p>
                </div>
                <div className="px-2">
                  <p className="text-xl font-semibold text-[#35452f]">50</p>
                  <p className="text-[11px] leading-tight text-[#5c5c50] sm:text-xs">pozycji</p>
                </div>
                <div className="px-2">
                  <p className="text-xl font-semibold text-[#35452f]">0</p>
                  <p className="text-[11px] leading-tight text-[#5c5c50] sm:text-xs">wysyłanych odpowiedzi</p>
                </div>
              </div>
            </div>
            <span className="landing-orbit landing-orbit-one" aria-hidden="true" />
            <span className="landing-orbit landing-orbit-two" aria-hidden="true" />
          </div>
        </section>

        <section id="obszary" aria-labelledby="modules-heading" className="landing-section scroll-mt-8 py-14 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="landing-eyebrow">Poznaj mapę</p>
            <h2 id="modules-heading" className="mt-2 text-2xl font-semibold tracking-tight text-[#263121] sm:text-3xl">
              Pięć obszarów. Twoja perspektywa.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
              Wybierz obszar, żeby zobaczyć, o czym są pytania. To opis obserwacji, nie etykieta ani wynik diagnostyczny.
            </p>
          </div>

          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {MODULES.map((module, index) => (
              <button
                key={module.title}
                type="button"
                aria-pressed={activeModule === index}
                onClick={() => setActiveModule(index)}
                className={`landing-module-option group min-h-36 rounded-2xl border p-4 text-left transition duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#35452f] ${
                  activeModule === index
                    ? 'border-[#526448] bg-[#e9e4c9] shadow-md shadow-[#35452f]/10'
                    : 'border-gray-200 bg-white hover:-translate-y-1 hover:border-[#9da889] hover:shadow-md'
                }`}
              >
                <span className="text-2xl" aria-hidden="true">{module.icon}</span>
                <span className="mt-3 block text-sm font-semibold leading-snug text-[#30372a]">{module.title}</span>
                <span className="mt-2 block text-xs font-medium text-[#59664b]">
                  {activeModule === index ? 'Wybrany obszar' : 'Zobacz opis'}
                </span>
              </button>
            ))}
          </div>

          <div key={activeModule} className="landing-module-detail mt-4 rounded-2xl bg-[#303b2b] p-5 text-white sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-7" aria-live="polite">
            <div className="flex items-start gap-4">
              <span className="rounded-xl bg-white/10 p-3 text-2xl" aria-hidden="true">{selectedModule.icon}</span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#d6d6b7]">Obszar {String(activeModule + 1).padStart(2, '0')}</p>
                <h3 className="mt-1 text-lg font-semibold">{selectedModule.title}</h3>
                <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/80">{selectedModule.desc}</p>
              </div>
            </div>
            <Link to="/method" className="mt-4 inline-flex shrink-0 items-center gap-2 text-sm font-semibold text-[#ece8ca] underline-offset-4 hover:underline focus-visible:outline-white sm:mt-0">
              O metodzie <span aria-hidden="true">↗</span>
            </Link>
          </div>
        </section>

        <section id="jak-to-dziala" aria-labelledby="how-heading" className="landing-section rounded-[2rem] bg-white px-5 py-10 shadow-sm ring-1 ring-gray-200/70 sm:px-9 sm:py-12">
          <div className="max-w-xl">
            <p className="landing-eyebrow">Bez pośpiechu</p>
            <h2 id="how-heading" className="mt-2 text-2xl font-semibold tracking-tight text-[#263121] sm:text-3xl">
              Krótki proces, w Twoim tempie.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-gray-600 sm:text-base">
              Możesz zrobić przerwę, pominąć pytanie albo zakończyć, kiedy chcesz.
            </p>
          </div>
          <ol className="mt-8 grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li key={step.number} className="landing-step rounded-2xl border border-[#e5e5d9] bg-[#faf9f2] p-5" style={{ animationDelay: `${index * 100}ms` }}>
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#e7e5cd] text-xs font-bold tracking-wide text-[#35452f]">{step.number}</span>
                <h3 className="mt-4 text-base font-semibold text-[#30372a]">{step.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-gray-600">{step.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="privacy-heading" className="landing-privacy mt-8 grid gap-5 rounded-[2rem] bg-[#e9e4c9] p-6 sm:grid-cols-[auto_1fr] sm:items-center sm:gap-7 sm:p-9">
          <div className="landing-privacy-mark flex h-14 w-14 items-center justify-center rounded-2xl bg-[#35452f] text-2xl text-white" aria-hidden="true">✳</div>
          <div>
            <h2 id="privacy-heading" className="text-lg font-semibold text-[#263121]">Twoje odpowiedzi zostają u Ciebie</h2>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-[#4f5144]">
              Domyślnie sesja działa tylko w pamięci tej karty. Nie ma konta ani wysyłania odpowiedzi na serwer. Zapis postępu w karcie możesz włączyć osobno.
            </p>
            <Link to="/privacy" className="mt-3 inline-flex text-sm font-semibold text-[#35452f] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#263121]">
              Przeczytaj o prywatności
            </Link>
          </div>
        </section>

        <details className="landing-disclosure mt-5 rounded-2xl border border-gray-200 bg-white px-5 py-4">
          <summary className="cursor-pointer text-sm font-semibold text-[#30372a] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#35452f]">
            Czym ta mapa nie jest
          </summary>
          <p className="mt-3 max-w-4xl text-sm leading-relaxed text-gray-600">
            To prototypowy, autorski kwestionariusz samoobserwacji bez walidacji klinicznej. Nie rozpoznaje zaburzeń, nie oblicza prawdopodobieństwa i nie zastępuje rozmowy ze specjalistą. Raport ma pomóc uporządkować własne obserwacje.
          </p>
        </details>
      </div>
    </div>
  )
}
