import { describe, it, expect } from 'vitest'
import { sessionReducer, createEmptySession } from '@/domain/sessionReducer'
import type { AssessmentSession } from '@/domain/models'

function freshSession(): AssessmentSession {
  return createEmptySession('sess-1', '2026-01-01T00:00:00Z')
}

describe('sessionReducer', () => {
  it('SET_RESPONSE ustawia wartość i stan answered', () => {
    const s = freshSession()
    const next = sessionReducer(s, {
      type: 'SET_RESPONSE',
      questionId: 'M1Q1',
      value: 2,
      timestamp: '2026-01-01T01:00:00Z',
    })
    const r = next.responses.find((r) => r.questionId === 'M1Q1')!
    expect(r.value).toBe(2)
    expect(r.state).toBe('answered')
    expect(r.answeredAt).toBe('2026-01-01T01:00:00Z')
  })

  it('SKIP_QUESTION odróżnia pominięcie od odpowiedzi liczbowej i specjalnej', () => {
    const s = freshSession()
    const next = sessionReducer(s, {
      type: 'SKIP_QUESTION',
      questionId: 'M1Q2',
      timestamp: '2026-01-01T01:00:00Z',
    })
    const r = next.responses.find((r) => r.questionId === 'M1Q2')!
    expect(r.value).toBeUndefined()
    expect(r.state).toBe('skipped')
  })

  it('SKIP_MODULE oznacza cały moduł jako not_shown', () => {
    const s = freshSession()
    const next = sessionReducer(s, {
      type: 'SKIP_MODULE',
      moduleId: 'M3',
      timestamp: '2026-01-01T01:00:00Z',
    })
    expect(next.skippedModules).toContain('M3')
    const m3Responses = next.responses.filter((r) => r.questionId.startsWith('M3'))
    expect(m3Responses.every((r) => r.state === 'not_shown')).toBe(true)
  })

  it('RESUME_MODULE przywraca pytania jako pending', () => {
    const s = freshSession()
    const skipped = sessionReducer(s, { type: 'SKIP_MODULE', moduleId: 'M3', timestamp: 'T' })
    const resumed = sessionReducer(skipped, { type: 'RESUME_MODULE', moduleId: 'M3' })
    expect(resumed.skippedModules).not.toContain('M3')
    const m3Responses = resumed.responses.filter((r) => r.questionId.startsWith('M3'))
    expect(m3Responses.every((r) => r.state === 'pending')).toBe(true)
  })

  it('odpowiedź po powrocie do pominiętego modułu usuwa jego status pominięcia', () => {
    const skipped = sessionReducer(freshSession(), { type: 'SKIP_MODULE', moduleId: 'M3', timestamp: 'T' })
    const answered = sessionReducer(skipped, { type: 'SET_RESPONSE', questionId: 'M3Q1', value: 2, timestamp: 'T2' })
    expect(answered.skippedModules).not.toContain('M3')
    expect(answered.responses.find((response) => response.questionId === 'M3Q1')?.value).toBe(2)
  })

  it('zmiana M3CTX na odpowiedź inną niż tak usuwa warunkowy okres doświadczenia', () => {
    const session = freshSession()
    const withContext = {
      ...session,
      contextAnswers: { difficultExperiencePeriod: 'adulthood' as const },
    }
    const changed = sessionReducer(withContext, {
      type: 'SET_RESPONSE', questionId: 'M3CTX', value: 'no', timestamp: 'T',
    })
    expect(changed.contextAnswers.difficultExperiencePeriod).toBeUndefined()
  })

  it('SET_CONTEXT zachowuje uzupełniający kontekst w sesji', () => {
    const next = sessionReducer(freshSession(), {
      type: 'SET_CONTEXT',
      contextAnswers: { socialSensoryHistory: 'yes' },
      timestamp: 'T',
    })
    expect(next.contextAnswers.socialSensoryHistory).toBe('yes')
    expect(next.lastActiveAt).toBe('T')
  })

  it('NEXT_QUESTION zwiększa indeks', () => {
    const s = freshSession()
    expect(s.currentQuestionIndex).toBe(0)
    const next = sessionReducer(s, { type: 'NEXT_QUESTION', timestamp: 'T' })
    expect(next.currentQuestionIndex).toBe(1)
  })

  it('PREV_QUESTION zmniejsza indeks, nie poniżej 0', () => {
    const s = freshSession()
    const prev = sessionReducer(s, { type: 'PREV_QUESTION' })
    expect(prev.currentQuestionIndex).toBe(0)

    const atTwo = sessionReducer(sessionReducer(s, { type: 'NEXT_QUESTION', timestamp: 'T' }), { type: 'NEXT_QUESTION', timestamp: 'T' })
    const backOne = sessionReducer(atTwo, { type: 'PREV_QUESTION' })
    expect(backOne.currentQuestionIndex).toBe(1)
  })

  it('CLEAR_SESSION resetuje odpowiedzi', () => {
    const s = freshSession()
    const withResp = sessionReducer(s, { type: 'SET_RESPONSE', questionId: 'M1Q1', value: 3, timestamp: 'T' })
    const cleared = sessionReducer(withResp, { type: 'CLEAR_SESSION' })
    const r = cleared.responses.find((r) => r.questionId === 'M1Q1')!
    expect(r.state).toBe('pending')
    expect(r.value).toBeUndefined()
  })

  it('SET_PERSIST zmienia flagę persistToStorage', () => {
    const s = freshSession()
    expect(s.persistToStorage).toBe(false)
    const next = sessionReducer(s, { type: 'SET_PERSIST', value: true })
    expect(next.persistToStorage).toBe(true)
  })

  it('GO_TO_QUESTION ustawia indeks', () => {
    const s = freshSession()
    const next = sessionReducer(s, { type: 'GO_TO_QUESTION', index: 10, timestamp: 'T' })
    expect(next.currentQuestionIndex).toBe(10)
  })
})
