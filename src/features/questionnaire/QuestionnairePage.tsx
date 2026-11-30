import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useSession, useSetResponse } from '@/features/questionnaire/SessionContext'
import { QUESTIONNAIRE } from '@/content/questionnaire'
import type { ModuleId, ResponseValue } from '@/domain/models'
import { nowISO } from '@/domain/utils'
import { QuestionCard } from '@/features/questionnaire/QuestionCard'
import { ProgressBar } from '@/components/ProgressBar'
import { Link } from 'react-router'

/** Wszystkie pytania spłaszczone z info o module */
const ALL_QUESTIONS = QUESTIONNAIRE.modules.flatMap((m) =>
  m.questions.map((q) => ({ ...q, moduleTitle: m.title, moduleTimeframe: m.timeframe })),
)

export function QuestionnairePage() {
  const navigate = useNavigate()
  const { session, dispatch, clearAndReset, storageWarning } = useSession()
  const setResponse = useSetResponse()
  const questionRef = useRef<HTMLDivElement>(null)

  // Sprawdź czy ktoś wszedł bezpośrednio bez onboardingu
  const hasStarted = session.responses.some((r) => r.state !== 'pending')
  const started = hasStarted || session.consentedAt !== undefined
  const idx = session.currentQuestionIndex
  const currentQ = ALL_QUESTIONS[idx]

  useEffect(() => {
    questionRef.current?.focus()
  }, [idx])

  if (!started) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 text-center">
        <p className="text-gray-700 mb-4">Aby wypełnić kwestionariusz, przejdź przez krótki onboarding.</p>
        <Link
          to="/onboarding"
          className="bg-teal-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-800"
        >
          Zacznij od onboardingu
        </Link>
      </div>
    )
  }

  const completedPositions = ALL_QUESTIONS.filter((question) => {
    const response = session.responses.find((item) => item.questionId === question.id)
    return response?.state === 'answered' || response?.state === 'skipped' || session.skippedModules.includes(question.moduleId)
  }).length

  const handleAnswer = (questionId: string, value: ResponseValue) => {
    const previousValue = session.responses.find((response) => response.questionId === questionId)?.value
    if (
      questionId === 'M3CTX' &&
      previousValue === 'yes' &&
      value !== 'yes' &&
      session.contextAnswers.difficultExperiencePeriod &&
      !window.confirm('Zmiana odpowiedzi ukryje i usunie wybrany okres kontekstu. Czy chcesz kontynuować?')
    ) return
    setResponse(questionId, value)
  }

  const handleNext = () => {
    const timestamp = nowISO()
    if (idx < ALL_QUESTIONS.length - 1) {
      dispatch({ type: 'NEXT_QUESTION', timestamp })
    } else {
      navigate('/context')
    }
  }

  const handleSkipQuestion = () => {
    if (!currentQ) return
    dispatch({ type: 'SKIP_QUESTION', questionId: currentQ.id, timestamp: nowISO() })
    handleNext()
  }

  const handlePrev = () => {
    dispatch({ type: 'PREV_QUESTION' })
  }

  const handleSkipModule = () => {
    const moduleId = currentQ?.moduleId as ModuleId
    dispatch({ type: 'SKIP_MODULE', moduleId, timestamp: nowISO() })
    // Przesuń na pierwsze pytanie następnego modułu
    const moduleEnd = ALL_QUESTIONS.map((q, i) => ({ q, i })).filter(({ q }) => q.moduleId === moduleId)
    const lastIdx = moduleEnd[moduleEnd.length - 1]?.i ?? idx
    dispatch({ type: 'GO_TO_QUESTION', index: Math.min(lastIdx + 1, ALL_QUESTIONS.length - 1), timestamp: nowISO() })
  }

  const handleFinish = () => {
    navigate('/context')
  }

  const handleClearData = () => {
    if (confirm('Czy na pewno chcesz usunąć wszystkie odpowiedzi? Tej operacji nie można cofnąć.')) {
      clearAndReset()
      navigate('/')
    }
  }

  if (!currentQ) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-8 text-center">
        <p className="text-gray-700 mb-4">Formularz zakończony.</p>
        <button
          onClick={() => navigate('/report')}
          className="bg-teal-700 text-white px-6 py-3 rounded-lg font-semibold"
        >
          Zobacz raport
        </button>
      </div>
    )
  }

  const currentResponse = session.responses.find((r) => r.questionId === currentQ.id)
  const isLastQuestion = idx === ALL_QUESTIONS.length - 1

  // Sprawdź czy to wejście do nowego modułu
  const prevQ = ALL_QUESTIONS[idx - 1]
  const isModuleStart = !prevQ || prevQ.moduleId !== currentQ.moduleId

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      {/* Storage warning */}
      {storageWarning && (
        <div role="alert" className="mb-4 bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
          {storageWarning}
        </div>
      )}

      {/* Postęp */}
      <div className="mb-6">
        <ProgressBar
          label={`Pozycje główne: ${completedPositions} z ${ALL_QUESTIONS.length}`}
          value={completedPositions}
          max={ALL_QUESTIONS.length}
        />
        <p className="text-xs text-gray-500 mt-1">
          Pytanie {idx + 1} z {ALL_QUESTIONS.length} · {currentQ.moduleTitle}
        </p>
      </div>

      {/* Wejście do modułu */}
      {isModuleStart && (
        <div className="mb-5 bg-teal-50 border border-teal-200 rounded-xl p-4">
          <p className="text-xs text-teal-600 uppercase tracking-wide font-semibold mb-1">
            Nowy obszar
          </p>
          <p className="font-semibold text-gray-800">{currentQ.moduleTitle}</p>
          <p className="text-sm text-gray-600 mt-1">
            Okres odniesienia: <strong>{currentQ.moduleTimeframe}</strong>
          </p>
          {QUESTIONNAIRE.modules.find((m) => m.id === currentQ.moduleId)?.canSkipEntireModule && (
            <button
              onClick={handleSkipModule}
              className="mt-3 text-sm text-teal-700 underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Pomiń cały ten obszar
            </button>
          )}
        </div>
      )}

      {/* Pytanie */}
      <div
        ref={questionRef}
        tabIndex={-1}
        className="outline-none"
        aria-live="polite"
        aria-atomic="true"
      >
        {currentResponse?.state === 'skipped' && (
          <p role="status" className="mb-3 rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm text-gray-600">
            To pytanie zostało pominięte. Możesz wybrać odpowiedź albo pominąć je ponownie.
          </p>
        )}
        <QuestionCard
          question={currentQ}
          currentResponse={currentResponse}
          onAnswer={handleAnswer}
          questionNumber={idx + 1}
          totalQuestions={ALL_QUESTIONS.length}
        />
      </div>

      {/* Nawigacja */}
      <div className="mt-6 flex flex-wrap gap-3 items-center justify-between">
        <div className="flex gap-2">
          <button
            onClick={handlePrev}
            disabled={idx === 0}
            className="border border-gray-300 text-gray-700 px-5 py-3 rounded-lg hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:opacity-40 disabled:cursor-not-allowed min-h-[44px]"
            aria-label="Poprzednie pytanie"
          >
            ← Wstecz
          </button>

          <button
            onClick={handleNext}
            className="bg-teal-700 text-white font-semibold px-6 py-3 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 transition-colors min-h-[44px]"
          >
            {isLastQuestion ? 'Dalej do kontekstu' : 'Dalej →'}
          </button>
          <button
            onClick={handleSkipQuestion}
            className="min-h-[44px] rounded-lg border border-gray-300 px-5 py-3 text-sm text-gray-700 hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            Pomiń pytanie
          </button>
        </div>

        <div className="flex gap-3 items-center text-sm">
          {!isLastQuestion && (
            <button
              onClick={handleFinish}
              className="text-teal-700 hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
            >
              Zakończ pytania i przejdź do kontekstu
            </button>
          )}
          <button
            onClick={handleClearData}
            className="text-red-600 hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600 text-xs"
          >
            Usuń moje odpowiedzi
          </button>
        </div>
      </div>
    </div>
  )
}
