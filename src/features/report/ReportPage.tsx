import { useMemo, useState } from 'react'
import { useNavigate, Link } from 'react-router'
import { useSession } from '@/features/questionnaire/SessionContext'
import { QUESTIONNAIRE } from '@/content/questionnaire'
import { buildReport } from '@/domain/reportEngine'
import { generateId, nowISO, formatDatePL } from '@/domain/utils'
import { triggerPrint } from '@/infrastructure/export'
import type { DomainSummary, EducationalCard, AssessmentReport, QuestionResponse } from '@/domain/models'

const AREA_LABELS: Record<string, string> = {
  M1_attention: 'Uwaga i organizacja',
  M2_social: 'Relacje, przewidywalność i bodźce',
  M3_stress: 'Reakcje na trudne doświadczenia',
  M4_intrusive: 'Natrętne myśli i powtarzane czynności',
  M5_mood: 'Nastrój',
  M5_worry: 'Zamartwianie i niepokój',
}

function DomainSummaryCard({ summary }: { summary: DomainSummary }) {
  const label = AREA_LABELS[summary.area] ?? summary.area

  return (
    <section
      aria-labelledby={`area-${summary.area}`}
      className="border border-gray-200 rounded-xl p-5 bg-white"
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <h3 id={`area-${summary.area}`} className="font-semibold text-gray-900 text-base">
          {label}
        </h3>
        <span className="text-xs text-gray-500 flex-shrink-0 text-right">{summary.timeframe}</span>
      </div>

      {summary.completeness === 'skipped' && (
        <p className="text-sm text-gray-500 italic">Ten obszar został pominięty.</p>
      )}

      {summary.completeness === 'no_data' && (
        <p className="text-sm text-gray-500 italic">Brak danych liczbowych — odpowiedź zero i brak odpowiedzi są różnymi stanami.</p>
      )}

      {(summary.completeness === 'sufficient' || summary.completeness === 'insufficient' || summary.completeness === 'no_data') && (
        <>
          {summary.answeredCount > 0 && (
            <p className="text-sm text-gray-700 mb-3">
              Często lub bardzo często zaznaczono{' '}
              <strong>{summary.highFrequencyCount}</strong> z{' '}
              <strong>{summary.answeredCount}</strong> udzielonych odpowiedzi liczbowych.
            </p>
          )}
          {(summary.skippedCount > 0 || summary.dontKnowCount > 0 || summary.notApplicableCount > 0 || summary.missingCount > 0) && (
            <p className="mb-3 text-xs text-gray-500">
              Brak odpowiedzi: {summary.missingCount}; pominięto: {summary.skippedCount}; „Nie wiem”: {summary.dontKnowCount}; „Nie dotyczy”: {summary.notApplicableCount}.
            </p>
          )}

          {summary.completeness === 'insufficient' && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-3">
              Za mało odpowiedzi do podsumowania tego obszaru
              (udzielono {summary.answeredCount} z wymaganych {summary.completenessThreshold}).
            </p>
          )}

          {summary.highlightedDifficulties.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2">
                Wskazane trudności (często / bardzo często):
              </p>
              <ul className="space-y-1" role="list">
                {summary.highlightedDifficulties.map((text, i) => (
                  <li key={i} className="text-sm text-gray-700 flex gap-2">
                    <span aria-hidden="true" className="text-teal-600 flex-shrink-0">•</span>
                    <span>{text}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {summary.highlightedDifficulties.length === 0 && summary.completeness === 'sufficient' && (
            <p className="text-sm text-gray-500">
              Żadna trudność nie była zaznaczana często lub bardzo często.
            </p>
          )}
        </>
      )}
    </section>
  )
}

function ContextSummary({ report, session }: { report: AssessmentReport; session: ReturnType<typeof useSession>['session'] }) {
  const context = report.contextAnswers
  const items: string[] = []
  const historyLabels: Record<string, string> = { yes: 'Tak', no: 'Nie', unsure: 'Nie wiem', skip: 'Wolę pominąć' }
  const courseLabels: Record<string, string> = {
    longstanding: 'Trudności są obecne od dawna',
    periodic: 'Trudności pojawiają się okresowo',
    changed_after_experience: 'Trudności zmieniły się po trudnym okresie lub doświadczeniu',
    mixed_or_varies: 'Trudności zmieniają się lub nakładają w różny sposób',
    unsure: 'Przebieg trudności jest niepewny',
    skip: 'Przebieg trudności pominięto',
  }
  const periodLabels: Record<string, string> = {
    childhood: 'dzieciństwo', adolescence: 'okres dorastania', adulthood: 'dorosłość',
    ongoing: 'różne okresy', unsure: 'nie wiem', skip: 'wolę pominąć',
  }
  const impactLabels: Record<string, string> = {
    none: 'nie zauważam wpływu',
    some: 'wpływ jest obecny',
    significant: 'wpływ jest duży',
    dontknow: 'nie wiem',
    skip: 'wolę pominąć',
  }
  const loadLabels: Record<string, string> = {
    sleep: 'sen', shift_work: 'praca zmianowa', overload: 'przeciążenie', illness: 'choroba',
    treatment_change: 'zmiana leczenia', none: 'żaden z wymienionych', unsure: 'nie wiem', skip: 'wolę pominąć',
  }
  const preferredLabels: Record<string, string> = {
    attention: 'Uwaga i organizacja', social_sensory: 'Relacje i bodźce', stress: 'Reakcje na trudne doświadczenia',
    intrusive: 'Natrętne myśli i powtarzane czynności', mood: 'Nastrój', worry: 'Zamartwianie',
    general: 'Ogólne funkcjonowanie', skip: 'Wolę pominąć',
  }

  if (context.socialSensoryHistory) items.push(`Historia trudności społecznych lub sensorycznych: ${historyLabels[context.socialSensoryHistory]}.`)
  if (context.difficultyCourse) items.push(`Przebieg trudności: ${courseLabels[context.difficultyCourse]}.`)
  if (context.difficultExperiencePeriod && session.responses.find((response) => response.questionId === 'M3CTX')?.value === 'yes') {
    items.push(`Ogólny okres trudnego doświadczenia: ${periodLabels[context.difficultExperiencePeriod]}.`)
  }
  const timelineResponse = session.responses.find((response) => response.questionId === 'M5Q9')
  if (timelineResponse?.state === 'answered' || timelineResponse?.state === 'skipped') {
    items.push(`Zmiana trudności z uwagą w czasie: ${responseLabel('M5Q9', timelineResponse, session.skippedModules.includes('M5'))}.`)
  }
  for (const [key, value] of Object.entries(context.functionalImpact ?? {})) {
    if (!value) continue
    const area = key === 'work' ? 'praca lub nauka' : key === 'home' ? 'dom' : key === 'relationships' ? 'relacje' : 'codzienne obowiązki'
    items.push(`Wpływ na ${area}: ${impactLabels[value]}.`)
  }
  if (context.sleepOrLoadContext?.length) {
    items.push(`Wskazany kontekst: ${context.sleepOrLoadContext.map((item) => loadLabels[item]).join(', ')}.`)
  }
  if (context.preferredFirstTopic) items.push(`Pierwszy wybrany temat: ${preferredLabels[context.preferredFirstTopic]}.`)

  if (items.length === 0) return null
  return (
    <section aria-labelledby="context-summary-heading" className="mb-8">
      <h2 id="context-summary-heading" className="mb-3 text-xl font-semibold text-gray-900">Kontekst do rozmowy</h2>
      <ul className="space-y-2 rounded-xl border border-gray-200 bg-white p-5 text-sm text-gray-700">
        {items.map((item) => <li key={item}>{item}</li>)}
      </ul>
      <p className="mt-2 text-xs text-gray-500">Kontekst nie wchodzi do liczników częstotliwości.</p>
      <Link to="/context" className="no-print mt-2 inline-block min-h-11 py-2 text-sm text-teal-700 underline underline-offset-2">Edytuj kontekst</Link>
    </section>
  )
}

function responseLabel(questionId: string, response: QuestionResponse | undefined, skippedModule: boolean): string {
  if (skippedModule) return 'Moduł pominięty'
  if (!response || response.state === 'pending' || response.state === 'not_shown') return 'Brak odpowiedzi'
  if (response.state === 'skipped') return 'Pominięto pytanie'
  const question = QUESTIONNAIRE.modules.flatMap((module) => module.questions).find((item) => item.id === questionId)
  if (!question || response.value === undefined) return 'Brak odpowiedzi'
  const value = response.value
  if (Array.isArray(value)) return value.map((item) => question.options.find((option) => option.value === item)?.label ?? item).join(', ') || 'Brak zaznaczenia'
  return question.options.find((option) => option.value === value)?.label ?? String(value)
}

function EducationCardView({ card, defaultExpanded }: { card: EducationalCard; defaultExpanded: boolean }) {
  const [expanded, setExpanded] = useState(defaultExpanded)

  return (
    <div className="border border-teal-200 rounded-xl bg-teal-50 p-4">
      <button
        onClick={() => setExpanded((p) => !p)}
        className="w-full flex justify-between items-start gap-3 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
        aria-expanded={expanded}
        aria-controls={`card-body-${card.cardId}`}
      >
        <span className="font-semibold text-gray-900 text-sm">{card.title}</span>
        <span className="text-teal-700 flex-shrink-0 text-lg" aria-hidden="true">
          {expanded ? '▲' : '▼'}
        </span>
      </button>

      {expanded && (
        <div id={`card-body-${card.cardId}`} className="mt-3 space-y-3">
          <p className="text-sm text-gray-800">{card.body}</p>

          <details className="text-xs">
            <summary className="text-teal-700 cursor-pointer hover:underline mb-1">
              Dlaczego to widzisz?
            </summary>
            <p className="text-gray-600 mt-1">{card.whyYouSeeThis}</p>
          </details>

          <div className="bg-white border border-gray-200 rounded px-3 py-2 text-xs text-gray-600">
            <strong>Granice wniosku:</strong> {card.limitations}
          </div>
        </div>
      )}
    </div>
  )
}

export function ReportPage() {
  const { session, dispatch, clearAndReset, storageWarning } = useSession()
  const navigate = useNavigate()

  const report = useMemo<AssessmentReport | null>(() => {
    // Sprawdź czy jest jakakolwiek odpowiedź
    const hasAny = session.responses.some((r) => r.state === 'answered')
    if (!hasAny) return null

    return buildReport(session, generateId(), nowISO())
  }, [session])

  if (!report) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-10 text-center">
        <h1 className="text-2xl font-bold text-gray-900 mb-4">Brak danych do raportu</h1>
        <p className="text-gray-600 mb-6 text-sm">
          Aby wygenerować raport, wypełnij co najmniej część kwestionariusza.
        </p>
        <div className="flex gap-3 justify-center flex-wrap">
          <Link
            to="/onboarding"
            className="bg-teal-700 text-white px-6 py-3 rounded-lg font-semibold hover:bg-teal-800"
          >
            Wypełnij kwestionariusz
          </Link>
          <Link to="/" className="border border-gray-300 text-gray-700 px-6 py-3 rounded-lg hover:bg-gray-50">
            Strona główna
          </Link>
        </div>
      </div>
    )
  }

  const handleClearData = () => {
    if (confirm('Czy na pewno chcesz usunąć wszystkie odpowiedzi? Raport zostanie wyczyszczony.')) {
      clearAndReset()
      navigate('/')
    }
  }

  const handleEditQuestion = (index: number) => {
    dispatch({ type: 'GO_TO_QUESTION', index, timestamp: nowISO() })
    navigate('/questionnaire')
  }

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Nagłówek raportu */}
      <div className="mb-6 print:mb-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Twój raport</h1>
        <p className="text-sm text-gray-500">
          Wygenerowano: {formatDatePL(report.generatedAt)} ·
          Wersja kwestionariusza: {report.questionnaireVersion} ·
          Wersja reguł: {report.rulesVersion}
        </p>
        {report.isPartial && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mt-2">
            Raport częściowy — nie wszystkie obszary zostały wypełnione.
          </p>
        )}
      </div>
      {storageWarning && <p role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 no-print">{storageWarning}</p>}

      {/* Disclaimer */}
      <section
        aria-label="Ważna informacja o charakterze raportu"
        className="mb-6 bg-gray-50 border border-gray-200 rounded-xl p-4 text-sm text-gray-700"
      >
        {report.disclaimer}
      </section>

      {/* Tematy do rozmowy ze specjalistą */}
      {report.consultationTopics.length > 0 && (
        <section aria-labelledby="topics-heading" className="mb-8">
          <h2 id="topics-heading" className="text-xl font-semibold text-gray-900 mb-4">
            Proponowane tematy do rozmowy ze specjalistą
          </h2>
          <ol className="space-y-3" role="list">
            {report.consultationTopics.map((topic, i) => (
              <li key={topic.id} className="flex gap-3 items-start">
                <span
                  aria-hidden="true"
                  className="bg-teal-100 text-teal-800 font-semibold rounded-full w-7 h-7 flex items-center justify-center flex-shrink-0 text-sm"
                >
                  {i + 1}
                </span>
                <div>
                  <p className="font-medium text-gray-900 text-sm">{topic.title}</p>
                  <p className="text-sm text-gray-600 mt-0.5">{topic.description}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>
      )}

      {/* Powiązania między obszarami */}
      {report.educationalCards.length > 0 && (
        <section aria-labelledby="connections-heading" className="mb-8">
          <h2 id="connections-heading" className="text-xl font-semibold text-gray-900 mb-4">
            Nakładanie się trudności
          </h2>
          <div className="space-y-3">
            {report.educationalCards.map((card, i) => (
              <EducationCardView
                key={card.cardId}
                card={card}
                defaultExpanded={i < 3}
              />
            ))}
          </div>
        </section>
      )}

      {/* Sześć obszarów */}
      <section aria-labelledby="areas-heading" className="mb-8">
        <h2 id="areas-heading" className="text-xl font-semibold text-gray-900 mb-4">
          Odpowiedzi w poszczególnych obszarach
        </h2>
        <div className="space-y-4">
          {report.domainSummaries.map((summary) => (
            <DomainSummaryCard key={summary.area} summary={summary} />
          ))}
        </div>
      </section>

      <ContextSummary report={report} session={session} />

      <section aria-labelledby="answers-heading" className="mb-8">
        <details className="rounded-xl border border-gray-200 bg-white p-5">
          <summary id="answers-heading" className="cursor-pointer font-semibold text-gray-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700">
            Pokaż wszystkie odpowiedzi, braki i pominięcia ({QUESTIONNAIRE.modules.reduce((count, module) => count + module.questions.length, 0)} pozycji)
          </summary>
          <div className="mt-4 space-y-5">
            {QUESTIONNAIRE.modules.map((module) => (
              <section key={module.id} aria-labelledby={`answers-${module.id}`}>
                <h3 id={`answers-${module.id}`} className="mb-2 font-semibold text-gray-800">{module.title}</h3>
                <ol className="space-y-3">
                  {module.questions.map((question) => {
                    const index = QUESTIONNAIRE.modules
                      .flatMap((item) => item.questions)
                      .findIndex((item) => item.id === question.id)
                    const response = session.responses.find((item) => item.questionId === question.id)
                    return (
                      <li key={question.id} className="border-t border-gray-100 pt-3">
                        <p className="text-sm font-medium text-gray-800">{question.text}</p>
                        <p className="mt-1 text-sm text-gray-600">{responseLabel(question.id, response, session.skippedModules.includes(module.id))}</p>
                        <button type="button" onClick={() => handleEditQuestion(index)} className="no-print mt-1 min-h-11 text-sm text-teal-700 underline underline-offset-2">
                          Edytuj odpowiedź
                        </button>
                      </li>
                    )
                  })}
                </ol>
              </section>
            ))}
          </div>
        </details>
      </section>

      {/* Akcje — bez druku i kont */}
      <div className="flex flex-wrap gap-3 items-center no-print border-t border-gray-200 pt-6">
        <button
          onClick={triggerPrint}
          className="bg-teal-700 text-white font-semibold px-6 py-3 rounded-lg hover:bg-teal-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px]"
        >
          Drukuj / zapisz jako PDF
        </button>

        <Link
          to="/questionnaire"
          className="border border-gray-300 text-gray-700 px-5 py-3 rounded-lg hover:bg-gray-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 min-h-[44px] inline-block"
        >
          Wróć do kwestionariusza
        </Link>

        <button
          onClick={handleClearData}
          className="text-red-600 text-sm hover:underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          Usuń moje odpowiedzi
        </button>
      </div>

      {/* Uwaga o koncie — bez fałszywego przycisku */}
      <div className="mt-4 text-xs text-gray-500 no-print">
        <p>
          Zapis raportu na koncie nie jest dostępny w tej wersji aplikacji.
          Aby zachować raport, skorzystaj z funkcji drukowania / PDF.
        </p>
      </div>

      {/* Oś czasu i wersje — stopka raportu */}
      <div className="mt-8 pt-4 border-t border-gray-200 text-xs text-gray-400 print:mt-6">
        <p>Raport ID: {report.reportId}</p>
        <p>Sesja: {report.sessionId}</p>
        <p>Wersje: questionnaire {report.questionnaireVersion} · rules {report.rulesVersion} · template {report.reportTemplateVersion}</p>
        <p className="mt-1">
          Niniejszy raport nie jest diagnozą medyczną ani kliniczną oceną stanu zdrowia.
          Przed publicznym uruchomieniem wymagany jest przegląd kliniczny i prawny.
        </p>
      </div>
    </div>
  )
}
