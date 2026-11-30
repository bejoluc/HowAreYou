import { describe, it, expect } from 'vitest'
import { buildDomainSummary, buildM5Summaries, completenessThreshold, isFrequencyValue, isHighFrequency } from '@/domain/completeness'
import { QUESTIONNAIRE } from '@/content/questionnaire'
import type { QuestionResponse } from '@/domain/models'

describe('completenessThreshold', () => {
  it('oblicza ceil(0.8 × n)', () => {
    expect(completenessThreshold(9)).toBe(8)   // ceil(7.2)
    expect(completenessThreshold(10)).toBe(8)  // ceil(8)
    expect(completenessThreshold(4)).toBe(4)   // ceil(3.2)
    expect(completenessThreshold(0)).toBe(0)
  })
})

describe('isFrequencyValue', () => {
  it('rozpoznaje wartości 0–3', () => {
    expect(isFrequencyValue(0)).toBe(true)
    expect(isFrequencyValue(3)).toBe(true)
    expect(isFrequencyValue('skip')).toBe(false)
    expect(isFrequencyValue('dontknow')).toBe(false)
    expect(isFrequencyValue(undefined)).toBe(false)
  })
})

describe('isHighFrequency', () => {
  it('zwraca true tylko dla 2 i 3', () => {
    expect(isHighFrequency(2)).toBe(true)
    expect(isHighFrequency(3)).toBe(true)
    expect(isHighFrequency(1)).toBe(false)
    expect(isHighFrequency(0)).toBe(false)
    expect(isHighFrequency('skip')).toBe(false)
    expect(isHighFrequency(undefined)).toBe(false)
  })
})

function makeResponses(qIds: string[], value: number | 'skip' | 'dontknow'): QuestionResponse[] {
  return qIds.map((id) => ({
    questionId: id,
    value: value as never,
    state: 'answered' as const,
    answeredAt: '2026-01-01T00:00:00Z',
  }))
}

describe('buildDomainSummary', () => {
  const m1 = QUESTIONNAIRE.modules.find((m) => m.id === 'M1')!
  const scoredQuestions = m1.questions.filter((q) => q.isScored)

  it('zwraca no_data gdy zero odpowiedzi liczbowych', () => {
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, [], m1.timeframe, false)
    expect(summary.completeness).toBe('no_data')
    expect(summary.answeredCount).toBe(0)
    expect(summary.highFrequencyCount).toBe(0)
  })

  it('zwraca skipped gdy moduł pominięty', () => {
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, [], m1.timeframe, true)
    expect(summary.completeness).toBe('skipped')
  })

  it('zwraca sufficient przy 8/9 pytań scored', () => {
    // Próg = ceil(0.8 × 9) = 8
    const responses = makeResponses(
      scoredQuestions.slice(0, 8).map((q) => q.id),
      2,
    )
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.completeness).toBe('sufficient')
    expect(summary.answeredCount).toBe(8)
  })

  it('zwraca insufficient przy 7/9 pytań scored (poniżej 8)', () => {
    const responses = makeResponses(
      scoredQuestions.slice(0, 7).map((q) => q.id),
      2,
    )
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.completeness).toBe('insufficient')
  })

  it('traktuje "skip" jako skipped, nie jako zero', () => {
    const responses: QuestionResponse[] = scoredQuestions.slice(0, 5).map((q) => ({
      questionId: q.id,
      value: 'skip' as const,
      state: 'answered' as const,
      answeredAt: '2026-01-01T00:00:00Z',
    }))
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.answeredCount).toBe(0) // skip nie jest odpowiedzią liczbową
    expect(summary.skippedCount).toBe(5)
    expect(summary.completeness).toBe('no_data') // brak odpowiedzi liczbowych
  })

  it('traktuje "dontknow" oddzielnie', () => {
    const responses: QuestionResponse[] = scoredQuestions.slice(0, 3).map((q) => ({
      questionId: q.id,
      value: 'dontknow' as const,
      state: 'answered' as const,
      answeredAt: '2026-01-01T00:00:00Z',
    }))
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.dontKnowCount).toBe(3)
    expect(summary.answeredCount).toBe(0)
  })

  it('odróżnia zero, nie dotyczy, nie wiem, pominięcie i brak odpowiedzi', () => {
    const responses: QuestionResponse[] = [
      { questionId: scoredQuestions[0]!.id, value: 0, state: 'answered' },
      { questionId: scoredQuestions[1]!.id, value: 'na', state: 'answered' },
      { questionId: scoredQuestions[2]!.id, value: 'dontknow', state: 'answered' },
      { questionId: scoredQuestions[3]!.id, value: 'skip', state: 'answered' },
      { questionId: scoredQuestions[4]!.id, state: 'skipped' },
    ]
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.answeredCount).toBe(1)
    expect(summary.highFrequencyCount).toBe(0)
    expect(summary.notApplicableCount).toBe(1)
    expect(summary.dontKnowCount).toBe(1)
    expect(summary.skippedCount).toBe(2)
    expect(summary.missingCount).toBe(4)
  })

  it('liczy highFrequencyCount dla wartości 2 i 3', () => {
    const high2 = makeResponses([scoredQuestions[0]!.id], 2)
    const high3 = makeResponses([scoredQuestions[1]!.id], 3)
    const low = makeResponses([scoredQuestions[2]!.id], 1)
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, [...high2, ...high3, ...low], m1.timeframe, false)
    expect(summary.highFrequencyCount).toBe(2)
  })

  it('highlightedDifficulties zawiera tekst pytań z wysoką częstotliwością', () => {
    const responses = makeResponses(
      scoredQuestions.slice(0, 8).map((q) => q.id),
      3,
    )
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, responses, m1.timeframe, false)
    expect(summary.highlightedDifficulties.length).toBeGreaterThan(0)
    expect(typeof summary.highlightedDifficulties[0]).toBe('string')
  })

  it('totalScoredQuestions nie zmienia się przy pominięciu pytań', () => {
    // Pominięte pytania nie zmniejszają pierwotnej liczby
    const summary = buildDomainSummary('M1_attention', 'M1', m1.questions, [], m1.timeframe, false)
    expect(summary.totalScoredQuestions).toBe(scoredQuestions.length)
  })
})

describe('buildM5Summaries', () => {
  const m5 = QUESTIONNAIRE.modules.find((m) => m.id === 'M5')!

  it('zwraca dwa oddzielne podsumowania', () => {
    const [mood, worry] = buildM5Summaries(m5, [], false)
    expect(mood.area).toBe('M5_mood')
    expect(worry.area).toBe('M5_worry')
  })

  it('nastrój i zamartwianie są oddzielne — nie łączy ich w jeden wynik', () => {
    // Odpowiedzi tylko na nastrój
    const moodIds = ['M5Q1', 'M5Q2', 'M5Q3', 'M5Q4']
    const responses = makeResponses(moodIds, 3)
    const [mood, worry] = buildM5Summaries(m5, responses, false)
    expect(mood.highFrequencyCount).toBe(4)
    expect(worry.highFrequencyCount).toBe(0)
  })
})
