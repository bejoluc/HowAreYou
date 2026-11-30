import type {
  QuestionDefinition,
  ModuleDefinition,
  QuestionResponse,
  ResponseValue,
  FrequencyValue,
  DomainArea,
  DomainSummary,
  CompletenessStatus,
  ModuleId,
} from '@/domain/models'

/**
 * Sprawdza, czy wartość to odpowiedź liczbowa (częstotliwościowa).
 */
export function isFrequencyValue(v: ResponseValue | undefined): v is FrequencyValue {
  return v === 0 || v === 1 || v === 2 || v === 3
}

/**
 * Sprawdza, czy wartość wskazuje na wysoką częstotliwość (2 lub 3).
 */
export function isHighFrequency(v: ResponseValue | undefined): boolean {
  return v === 2 || v === 3
}

/**
 * Oblicza próg kompletności: ceil(0.8 × liczba pytań z punktami).
 * To techniczna reguła kompletności, nie próg kliniczny.
 */
export function completenessThreshold(scoredQuestionCount: number): number {
  return Math.ceil(0.8 * scoredQuestionCount)
}

/**
 * Buduje DomainSummary dla danego obszaru.
 * Pominięte pytania nie zmniejszają pierwotnej liczby pytań.
 * Zero odpowiedzi = brak danych (no_data), nie interpretacja pozytywna.
 */
export function buildDomainSummary(
  area: DomainArea,
  moduleId: ModuleId,
  moduleQuestions: QuestionDefinition[],
  responses: QuestionResponse[],
  timeframe: string,
  moduleSkipped: boolean,
): DomainSummary {
  if (moduleSkipped) {
    const scored = moduleQuestions.filter((q) => q.isScored)
    return {
      area,
      moduleId,
      totalScoredQuestions: scored.length,
      answeredCount: 0,
      skippedCount: 0,
      dontKnowCount: 0,
      notApplicableCount: 0,
      missingCount: scored.length,
      highFrequencyCount: 0,
      completeness: 'skipped',
      completenessThreshold: completenessThreshold(scored.length),
      highlightedDifficulties: [],
      timeframe,
    }
  }

  const scoredQuestions = moduleQuestions.filter((q) => q.isScored)
  const threshold = completenessThreshold(scoredQuestions.length)

  const responseMap = new Map(responses.map((r) => [r.questionId, r]))

  let answeredCount = 0
  let skippedCount = 0
  let dontKnowCount = 0
  let notApplicableCount = 0
  let highFrequencyCount = 0
  const highlightedDifficulties: string[] = []

  for (const q of scoredQuestions) {
    const resp = responseMap.get(q.id)
    if (!resp || resp.state === 'pending' || resp.state === 'not_shown') continue

    if (resp.state === 'skipped') {
      skippedCount++
      continue
    }

    const v = resp.value
    if (isFrequencyValue(v)) {
      answeredCount++
      if (isHighFrequency(v)) {
        highFrequencyCount++
        highlightedDifficulties.push(q.text)
      }
    } else if (v === 'skip') {
      skippedCount++
    } else if (v === 'dontknow') {
      dontKnowCount++
    } else if (v === 'na') {
      notApplicableCount++
    }
  }

  const missingCount = Math.max(
    0,
    scoredQuestions.length - answeredCount - skippedCount - dontKnowCount - notApplicableCount,
  )

  let completeness: CompletenessStatus
  if (answeredCount === 0) {
    completeness = 'no_data'
  } else if (answeredCount >= threshold) {
    completeness = 'sufficient'
  } else {
    completeness = 'insufficient'
  }

  return {
    area,
    moduleId,
    totalScoredQuestions: scoredQuestions.length,
    answeredCount,
    skippedCount,
    dontKnowCount,
    notApplicableCount,
    missingCount,
    highFrequencyCount,
    completeness,
    completenessThreshold: threshold,
    highlightedDifficulties,
    timeframe,
  }
}

/**
 * Buduje M5 jako dwa osobne obszary: M5_mood i M5_worry.
 */
export function buildM5Summaries(
  m5Module: ModuleDefinition,
  responses: QuestionResponse[],
  moduleSkipped: boolean,
): [DomainSummary, DomainSummary] {
  const moodIds = new Set(['M5Q1', 'M5Q2', 'M5Q3', 'M5Q4'])
  const worryIds = new Set(['M5Q5', 'M5Q6', 'M5Q7', 'M5Q8'])

  const moodQuestions = m5Module.questions.filter((q) => moodIds.has(q.id))
  const worryQuestions = m5Module.questions.filter((q) => worryIds.has(q.id))

  const moodSummary = buildDomainSummary(
    'M5_mood',
    'M5',
    moodQuestions,
    responses,
    m5Module.timeframe,
    moduleSkipped,
  )
  const worrySummary = buildDomainSummary(
    'M5_worry',
    'M5',
    worryQuestions,
    responses,
    m5Module.timeframe,
    moduleSkipped,
  )

  return [moodSummary, worrySummary]
}
