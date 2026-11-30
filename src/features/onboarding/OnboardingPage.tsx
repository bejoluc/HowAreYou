import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useSession, loadDraft } from '@/features/questionnaire/SessionContext'
import { nowISO, generateId } from '@/domain/utils'
import { clearDraft } from '@/infrastructure/sessionStorage'
import { createEmptySession } from '@/domain/sessionReducer'

export function OnboardingPage() {
  const { dispatch } = useSession()
  const navigate = useNavigate()
  const [ageConfirmed, setAgeConfirmed] = useState(false)
  const [step, setStep] = useState<'info' | 'age' | 'storage' | 'resume'>('info')
  const [draftNotice, setDraftNotice] = useState<string | null>(null)

  // Sprawdź draft przy wejściu na onboarding
  const handleStart = () => {
    const draft = loadDraft()
    if (draft.ok && draft.session.responses.some((r) => r.state === 'answered' || r.state === 'skipped')) {
      setStep('resume')
    } else {
      setDraftNotice(
        !draft.ok && draft.reason === 'version_mismatch'
          ? 'Znaleziony szkic pochodzi z innej wersji pytań lub reguł. Nie został wznowiony; możesz rozpocząć nową sesję.'
          : !draft.ok && draft.reason === 'expired'
            ? 'Zapisany szkic wygasł po 24 godzinach i został usunięty.'
            : !draft.ok && draft.reason === 'invalid'
              ? 'Zapisany szkic jest uszkodzony i nie został wznowiony.'
              : !draft.ok && draft.reason === 'storage_error'
                ? 'Nie można odczytać pamięci przeglądarki. Możesz kontynuować bez zapisywania postępu.'
                : null,
      )
      setStep('age')
    }
  }

  const handleResume = () => {
    const draft = loadDraft()
    if (draft.ok) {
      dispatch({ type: 'RESTORE_SESSION', session: draft.session })
      navigate('/questionnaire')
    } else {
      setDraftNotice('Nie udało się wznowić szkicu. Możesz rozpocząć nową sesję.')
      setStep('age')
    }
  }

  const handleNewSession = () => {
    clearDraft()
    dispatch({ type: 'CLEAR_SESSION' })
    setDraftNotice(null)
    setStep('age')
  }

  const handleAgeConfirm = () => {
    if (!ageConfirmed) return
    setStep('storage')
  }

  const handleStorageChoice = (persist: boolean) => {
    clearDraft()
    const startedAt = nowISO()
    const freshSession = createEmptySession(generateId(), startedAt)
    dispatch({
      type: 'RESTORE_SESSION',
      session: {
        ...freshSession,
        persistToStorage: persist,
        consentedAt: startedAt,
      },
    })
    navigate('/questionnaire')
  }

  if (step === 'info') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Zanim zaczniesz</h1>

        <div className="space-y-5 text-gray-700">
          <section aria-labelledby="about-heading">
            <h2 id="about-heading" className="font-semibold text-gray-800 mb-2">Czym jest ten kwestionariusz</h2>
            <p className="text-sm">
              To autorski kwestionariusz samoobserwacji w wersji prototypowej. Pomaga zebrać i uporządkować
              to, co obserwujesz u siebie, i przygotować się do rozmowy ze specjalistą.
            </p>
            <p className="text-sm mt-2">
              <strong>Nie jest narzędziem diagnostycznym.</strong> Nie podaje diagnoz, rozpoznań ani
              procentów ryzyka. Nie zastępuje oceny specjalisty.
            </p>
          </section>

          <section aria-labelledby="data-heading">
            <h2 id="data-heading" className="font-semibold text-gray-800 mb-2">Jak przechowywane są Twoje odpowiedzi</h2>
            <p className="text-sm">
              Domyślnie odpowiedzi są przechowywane <strong>tylko w pamięci bieżącej karty przeglądarki</strong>.
              Odświeżenie lub zamknięcie karty spowoduje ich utratę.
            </p>
            <p className="text-sm mt-2">
              Możesz zdecydować się na opcjonalne zapisanie postępu w pamięci sesji przeglądarki
              (sessionStorage). Szkic wygasa po 24 godzinach. Zamknięcie karty zwykle kończy sesję,
              ale przeglądarka może ją odtworzyć.
              <strong> sessionStorage nie jest zaszyfrowany</strong> — nie traktuj go jako bezpiecznego miejsca
              przechowywania wrażliwych danych.
            </p>
            <p className="text-sm mt-2">
              Odpowiedzi nie są wysyłane na żaden serwer. Raport jest generowany wyłącznie lokalnie.
            </p>
          </section>

          <section aria-labelledby="time-heading">
            <h2 id="time-heading" className="font-semibold text-gray-800 mb-2">Czas i tempo</h2>
            <p className="text-sm">
              Formularz zawiera 50 pytań w pięciu obszarach. Możesz wypełniać w dowolnym tempie,
              pomijać pytania i wracać do poprzednich odpowiedzi. Nie ma limitu czasu.
            </p>
          </section>
        </div>

        <div className="mt-8">
          {draftNotice && <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{draftNotice}</p>}
          <button
            onClick={handleStart}
            className="bg-teal-700 text-white font-semibold px-8 py-3 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 transition-colors min-h-[44px]"
          >
            Rozumiem, chcę kontynuować
          </button>
        </div>
      </div>
    )
  }

  if (step === 'resume') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Znaleziono poprzednią sesję</h1>
        <p className="text-gray-700 mb-6 text-sm">
          W pamięci przeglądarki znaleziono poprzednio rozpoczętą sesję. Czy chcesz ją wznowić?
        </p>
        <div className="flex gap-3 flex-wrap">
          <button
            onClick={handleResume}
            className="bg-teal-700 text-white font-semibold px-6 py-3 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
          >
            Wznów poprzednią sesję
          </button>
          <button
            onClick={handleNewSession}
            className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
          >
            Zacznij od nowa
          </button>
        </div>
      </div>
    )
  }

  if (step === 'age') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Potwierdzenie wieku</h1>
        {draftNotice && <p role="status" className="mb-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{draftNotice}</p>}
        <p className="text-gray-700 mb-4 text-sm">
          Ta aplikacja jest przeznaczona dla osób pełnoletnich (18+).
          Nie zbieramy daty urodzenia — potwierdzenie jest wyłącznie deklaratywne.
        </p>

        <div className="mb-6">
          <label className="flex items-start gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={ageConfirmed}
              onChange={(e) => setAgeConfirmed(e.target.checked)}
              className="mt-1 w-5 h-5 accent-teal-700 cursor-pointer"
              aria-describedby="age-confirm-desc"
            />
            <span id="age-confirm-desc" className="text-sm text-gray-700">
              Potwierdzam, że mam ukończone 18 lat i zapoznałem/am się z informacją o kwestionariuszu.
            </span>
          </label>
        </div>

        <div className="flex gap-3">
          <button
            onClick={() => setStep('info')}
            className="border border-gray-300 text-gray-700 px-5 py-3 rounded-lg hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
          >
            Wróć
          </button>
          <button
            onClick={handleAgeConfirm}
            disabled={!ageConfirmed}
            className="bg-teal-700 text-white font-semibold px-8 py-3 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors min-h-[44px]"
          >
            Dalej
          </button>
        </div>
      </div>
    )
  }

  if (step === 'storage') {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Przechowywanie postępu</h1>

        <p className="text-gray-700 mb-2 text-sm">
          <strong>Domyślnie:</strong> odpowiedzi są przechowywane tylko w pamięci bieżącej karty.
          Odświeżenie lub zamknięcie karty usunie postęp.
        </p>
        <p className="text-gray-700 mb-6 text-sm">
          <strong>Opcja zapisywania:</strong> możesz włączyć przechowywanie postępu w pamięci sesji
          przeglądarki (sessionStorage). Dane są automatycznie usuwane po 24 godzinach lub przy zamknięciu
          przeglądarki. Przeglądarka może jednak odtworzyć sesję — nie jest to gwarancją bezwzględnego usunięcia.
        </p>

        <div className="flex flex-col gap-3">
          <button
            onClick={() => handleStorageChoice(false)}
            className="border-2 border-gray-300 text-gray-700 px-6 py-4 rounded-lg text-left hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
          >
            <span className="font-semibold block">Nie zapisuj postępu</span>
            <span className="text-sm text-gray-600">Odpowiedzi tylko w bieżącej karcie (zalecane)</span>
          </button>

          <button
            onClick={() => handleStorageChoice(true)}
            className="border-2 border-gray-300 text-gray-700 px-6 py-4 rounded-lg text-left hover:border-teal-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
          >
            <span className="font-semibold block">Zapisz postęp w tej karcie</span>
            <span className="text-sm text-gray-600">
              Używa sessionStorage — nie jest bezpieczny ani szyfrowany. Dane znikają po 24h lub zamknięciu przeglądarki.
            </span>
          </button>
        </div>
      </div>
    )
  }

  return null
}
