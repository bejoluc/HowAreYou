import { useNavigate } from 'react-router'
import { useSession } from '@/features/questionnaire/SessionContext'
import { nowISO } from '@/domain/utils'
import type { ContextAnswers, ExperiencePeriod, ImpactLevel, LoadContext } from '@/domain/models'

const IMPACT_OPTIONS: Array<[ImpactLevel, string]> = [
  ['none', 'Nie zauważam wpływu'],
  ['some', 'Wpływ jest obecny'],
  ['significant', 'Wpływ jest duży'],
  ['dontknow', 'Nie wiem'],
  ['skip', 'Wolę pominąć'],
]

const LOAD_OPTIONS = [
  ['sleep', 'Sen'],
  ['shift_work', 'Praca zmianowa'],
  ['overload', 'Przeciążenie obowiązkami lub bodźcami'],
  ['illness', 'Choroba'],
  ['treatment_change', 'Zmiana leczenia'],
  ['none', 'Żaden z wymienionych kontekstów'],
  ['unsure', 'Nie wiem'],
  ['skip', 'Wolę pominąć'],
] as const

export function ContextPage() {
  const navigate = useNavigate()
  const { session, dispatch, storageWarning } = useSession()
  const answers = session.contextAnswers
  const wantsExperienceContext = session.responses.find((response) => response.questionId === 'M3CTX')?.value === 'yes'
  const contextValues = [
    answers.socialSensoryHistory,
    answers.difficultyCourse,
    ...(wantsExperienceContext ? [answers.difficultExperiencePeriod] : []),
    ...Object.values(answers.functionalImpact ?? {}),
    answers.sleepOrLoadContext?.length ? 'selected' : undefined,
    answers.preferredFirstTopic,
  ]
  const contextCompleted = contextValues.filter((value) => value !== undefined).length

  const update = (next: ContextAnswers) => {
    dispatch({ type: 'SET_CONTEXT', contextAnswers: next, timestamp: nowISO() })
  }

  const setImpact = (key: keyof NonNullable<ContextAnswers['functionalImpact']>, value: ImpactLevel | undefined) => {
    const impact = { ...answers.functionalImpact }
    if (value) impact[key] = value
    else delete impact[key]
    update({ ...answers, functionalImpact: impact })
  }

  const toggleLoadContext = (value: string) => {
    const typedValue = value as LoadContext
    const selected = answers.sleepOrLoadContext ?? []
    const exclusive = typedValue === 'none' || typedValue === 'unsure' || typedValue === 'skip'
    const next = exclusive
      ? selected.includes(typedValue) ? [] : [typedValue]
      : selected.includes(typedValue)
        ? selected.filter((item) => item !== typedValue)
        : [...selected.filter((item) => item !== 'none' && item !== 'unsure' && item !== 'skip'), typedValue]
    update({ ...answers, sleepOrLoadContext: next })
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <p className="text-sm font-semibold text-teal-700 mb-2">Kontekst uzupełniający · etap opcjonalny</p>
      <h1 className="text-2xl font-bold text-gray-900 mb-3">Co warto uwzględnić w rozmowie?</h1>
      <p className="text-sm text-gray-600 mb-6">
        Te pytania nie mają punktów. Odpowiedz tylko na to, co chcesz; możesz zostawić pola puste.
        Nie opisuj zdarzeń ani szczegółów zdrowotnych.
      </p>
      <p className="mb-5 text-xs text-gray-500" aria-live="polite">
        Kontekst uzupełniający: {contextCompleted} z {contextValues.length} pól ma odpowiedź. Każde pole jest opcjonalne.
      </p>
      {storageWarning && <p role="alert" className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">{storageWarning}</p>}

      <div className="space-y-6">
        <fieldset className="rounded-xl border border-gray-200 bg-white p-5">
          <legend className="px-1 font-semibold text-gray-900">Czy trudności społeczne lub sensoryczne były obecne wcześniej w życiu?</legend>
          <p className="mb-3 text-xs text-gray-500">Nie jest to kryterium rozstrzygające. Wspomnienia mogą być niepełne.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {[
              ['yes', 'Tak'], ['no', 'Nie'], ['unsure', 'Nie wiem'], ['skip', 'Wolę pominąć'],
            ].map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2">
                <input type="radio" name="socialSensoryHistory" value={value} checked={answers.socialSensoryHistory === value} onChange={() => update({ ...answers, socialSensoryHistory: value as NonNullable<ContextAnswers['socialSensoryHistory']> })} />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {wantsExperienceContext && (
          <label className="block rounded-xl border border-gray-200 bg-white p-5 text-sm font-medium text-gray-800">
            Jeśli chcesz, zaznacz ogólny okres, którego dotyczy kontekst
            <p className="my-2 text-xs font-normal text-gray-500">Nie podawaj opisu ani szczegółów zdarzenia. Możesz pominąć to pytanie.</p>
            <select className="block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 font-normal" value={answers.difficultExperiencePeriod ?? ''} onChange={(event) => update({ ...answers, difficultExperiencePeriod: event.target.value ? event.target.value as ExperiencePeriod : undefined })}>
              <option value="">Nie odpowiadaj</option>
              <option value="childhood">Dzieciństwo</option>
              <option value="adolescence">Okres dorastania</option>
              <option value="adulthood">Dorosłość</option>
              <option value="ongoing">Trwa lub powraca w różnych okresach</option>
              <option value="unsure">Nie wiem</option>
              <option value="skip">Wolę pominąć</option>
            </select>
          </label>
        )}

        <fieldset className="rounded-xl border border-gray-200 bg-white p-5">
          <legend className="px-1 font-semibold text-gray-900">Jak zmieniały się trudności w czasie?</legend>
          <p className="mb-3 text-xs text-gray-500">Możesz wybrać jedną odpowiedź. Trudności mogą mieć więcej niż jeden przebieg.</p>
          <div className="grid gap-2">
            {[
              ['longstanding', 'Są obecne od dawna'],
              ['periodic', 'Pojawiają się okresowo'],
              ['changed_after_experience', 'Zmieniły się po trudnym okresie lub doświadczeniu'],
              ['mixed_or_varies', 'Zmieniają się lub nakładają w różny sposób'],
              ['unsure', 'Nie wiem / trudno powiedzieć'],
              ['skip', 'Wolę pominąć'],
            ].map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2">
                <input type="radio" name="difficultyCourse" value={value} checked={answers.difficultyCourse === value} onChange={() => update({ ...answers, difficultyCourse: value as NonNullable<ContextAnswers['difficultyCourse']> })} />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-gray-200 bg-white p-5">
          <legend className="px-1 font-semibold text-gray-900">Na ile trudności wpływają na te obszary?</legend>
          <p className="mb-4 text-xs text-gray-500">To opis Twojej perspektywy, nie skala kliniczna.</p>
          <div className="space-y-4">
            {([
              ['work', 'Praca lub nauka'],
              ['home', 'Dom'],
              ['relationships', 'Relacje'],
              ['dailyTasks', 'Codzienne obowiązki'],
            ] as const).map(([key, label]) => (
              <label key={key} className="block text-sm font-medium text-gray-800">
                {label}
                <select className="mt-1 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 font-normal" value={answers.functionalImpact?.[key] ?? ''} onChange={(event) => setImpact(key, event.target.value ? event.target.value as ImpactLevel : undefined)}>
                  <option value="">Nie odpowiadaj</option>
                  {IMPACT_OPTIONS.map(([value, optionLabel]) => <option key={value} value={value}>{optionLabel}</option>)}
                </select>
              </label>
            ))}
          </div>
        </fieldset>

        <fieldset className="rounded-xl border border-gray-200 bg-white p-5">
          <legend className="px-1 font-semibold text-gray-900">Czy któryś z tych kontekstów ma znaczenie?</legend>
          <p className="mb-3 text-xs text-gray-500">Zaznacz kategorie, bez nazw leków i szczegółów zdrowotnych. Możesz wybrać kilka.</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {LOAD_OPTIONS.map(([value, label]) => (
              <label key={value} className="flex min-h-11 items-center gap-3 rounded-lg border border-gray-200 px-3 py-2">
                <input type="checkbox" checked={(answers.sleepOrLoadContext ?? []).includes(value)} onChange={() => toggleLoadContext(value)} />
                <span className="text-sm">{label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <label className="block rounded-xl border border-gray-200 bg-white p-5 text-sm font-medium text-gray-800">
          Który temat chcesz omówić jako pierwszy?
          <select className="mt-2 block min-h-11 w-full rounded-lg border border-gray-300 bg-white px-3 font-normal" value={answers.preferredFirstTopic ?? ''} onChange={(event) => update({ ...answers, preferredFirstTopic: event.target.value ? event.target.value as NonNullable<ContextAnswers['preferredFirstTopic']> : undefined })}>
            <option value="">Nie wybieram teraz</option>
            <option value="attention">Uwaga i organizacja</option>
            <option value="social_sensory">Relacje i bodźce</option>
            <option value="stress">Reakcje na trudne doświadczenia</option>
            <option value="intrusive">Natrętne myśli i powtarzane czynności</option>
            <option value="mood">Nastrój</option>
            <option value="worry">Zamartwianie</option>
            <option value="general">Ogólne funkcjonowanie</option>
            <option value="skip">Wolę pominąć</option>
          </select>
        </label>
      </div>

      <div className="mt-8 flex flex-wrap gap-3 border-t border-gray-200 pt-5">
        <button type="button" onClick={() => navigate('/questionnaire')} className="min-h-11 rounded-lg border border-gray-300 px-5 py-3 text-gray-700 hover:bg-gray-50">Wstecz do pytań</button>
        <button type="button" onClick={() => navigate('/report')} className="min-h-11 rounded-lg bg-teal-700 px-6 py-3 font-semibold text-white hover:bg-teal-800">Zobacz raport</button>
        <button type="button" onClick={() => navigate('/report')} className="min-h-11 px-3 py-3 text-sm text-teal-700 underline">Pomiń kontekst</button>
      </div>
    </div>
  )
}
