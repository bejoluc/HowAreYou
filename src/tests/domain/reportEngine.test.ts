import { describe, it, expect } from 'vitest'
import { buildReport, RULES_VERSION } from '@/domain/reportEngine'
import { createEmptySession } from '@/domain/sessionReducer'
import { QUESTIONNAIRE } from '@/content/questionnaire'
import type { QuestionResponse } from '@/domain/models'

function makeSession(responsePairs: Array<[string, number | string]>) {
  const session = createEmptySession('test-session-1', '2026-01-01T00:00:00Z')
  const updatedResponses: QuestionResponse[] = session.responses.map((r) => {
    const pair = responsePairs.find(([id]) => id === r.questionId)
    if (pair) {
      return { ...r, value: pair[1] as never, state: 'answered' as const, answeredAt: '2026-01-01T00:00:00Z' }
    }
    return r
  })
  return { ...session, responses: updatedResponses }
}

/** Helper: zaznacza wszystkie pytania scored z podanego modułu jako wartość v */
function answerModule(moduleId: string, value: number): Array<[string, number]> {
  const mod = QUESTIONNAIRE.modules.find((m) => m.id === moduleId)!
  return mod.questions
    .filter((q) => q.isScored)
    .map((q) => [q.id, value])
}

describe('buildReport — podstawowe', () => {
  it('generuje raport bez błędów z pustą sesją (częściową)', () => {
    // Musimy dodać przynajmniej jedną odpowiedź
    const withOne = makeSession([['M1Q1', 2]])
    const report = buildReport(withOne, 'report-1', '2026-01-01T12:00:00Z')
    expect(report.reportId).toBe('report-1')
    expect(report.sessionId).toBe('test-session-1')
    expect(report.questionnaireVersion).toBe(QUESTIONNAIRE.questionnaireVersion)
    expect(report.rulesVersion).toBe(RULES_VERSION)
    expect(report.domainSummaries).toHaveLength(6) // 6 obszarów
    expect(report.isPartial).toBe(true)
    expect(report.disclaimer).toContain('Nie jest diagnozą')
  })

  it('nie zawiera diagnoz ani procentów ryzyka w disclaimer', () => {
    const session = makeSession([['M1Q1', 3]])
    const report = buildReport(session, 'r2', '2026-01-01T12:00:00Z')
    expect(report.disclaimer).not.toMatch(/diagnoz[ay]/i)
    // disclaimer sam z siebie wspomina "Nie jest diagnozą" — to ok
    // sprawdzamy że NIE ma "prawdopodobieństwo" ani "ryzyko"
    expect(report.disclaimer).not.toContain('ryzyko')
    expect(report.disclaimer).not.toContain('prawdopodobieństwo')
  })
})

describe('buildReport — Reguła A (uwaga + dzieciństwo + nastrój)', () => {
  it('dopasowuje regułę A gdy spełnione warunki', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'yes'],           // dzieciństwo: tak
      ...answerModule('M5', 2).slice(0, 4), // nastrój: odpowiedzi
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-A', '2026-01-01T12:00:00Z')
    const ruleA = report.ruleMatches.find((r) => r.ruleId === 'rule-A')
    expect(ruleA).toBeDefined()
    expect(ruleA?.templateId).toBe('tpl-overlap-attention-childhood-mood')
    // Karta nie może zawierać diagnozy
    const cardA = report.educationalCards.find((c) => c.sourceRuleIds.includes('rule-A'))
    expect(cardA?.body).not.toContain('diagnoza')
    expect(cardA?.body).toContain('Formularz nie ustala')
  })

  it('NIE dopasowuje reguły A gdy dzieciństwo = nie', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'no'],
      ...answerModule('M5', 2).slice(0, 4),
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-A-no', '2026-01-01T12:00:00Z')
    const ruleA = report.ruleMatches.find((r) => r.ruleId === 'rule-A')
    expect(ruleA).toBeUndefined()
  })

  it('nie uznaje nieczęstych odpowiedzi nastroju za aktualne obciążenie', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'yes'],
      ...answerModule('M5', 1).slice(0, 4),
    ]
    const report = buildReport(makeSession(responses), 'r-A-low-mood', '2026-01-01T12:00:00Z')
    expect(report.ruleMatches.some((rule) => rule.ruleId === 'rule-A')).toBe(false)
  })
})

describe('buildReport — Reguła B (uwaga + niedawna zmiana)', () => {
  it('dopasowuje regułę B gdy M5Q9 = worse_recent', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M5Q9', 'worse_recent'],
      ...answerModule('M5', 2).slice(0, 4), // nastrój: kompletność i częste odpowiedzi
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-B', '2026-01-01T12:00:00Z')
    const ruleB = report.ruleMatches.find((r) => r.ruleId === 'rule-B')
    expect(ruleB).toBeDefined()
    // Karta NIE wyklucza ADHD
    const cardB = report.educationalCards.find((c) => c.sourceRuleIds.includes('rule-B'))
    expect(cardB?.body).not.toContain('wyklucza ADHD')
    expect(cardB?.body).not.toContain('zamiast ADHD')
  })

  it('nie dopasowuje reguły B bez deklarowanej niedawnej zmiany', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M5Q9', 'varies'],
      ...answerModule('M5', 2).slice(0, 4),
    ]
    const report = buildReport(makeSession(responses), 'r-B-no-change', '2026-01-01T12:00:00Z')
    expect(report.ruleMatches.some((rule) => rule.ruleId === 'rule-B')).toBe(false)
  })
})

describe('buildReport — Reguła C (uwaga + społeczne/sensoryczne)', () => {
  it('dopasowuje regułę C i karta NIE twierdzi "wykryliśmy AuDHD"', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ...answerModule('M2', 2).slice(0, 8),
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-C', '2026-01-01T12:00:00Z')
    const ruleC = report.ruleMatches.find((r) => r.ruleId === 'rule-C')
    expect(ruleC).toBeDefined()
    const cardC = report.educationalCards.find((c) => c.sourceRuleIds.includes('rule-C'))
    expect(cardC?.body).not.toContain('wykryliśmy AuDHD')
    expect(cardC?.limitations).toContain('AuDHD')
  })
})

describe('buildReport — Reguła D (uwaga + reakcje stresowe)', () => {
  it('opisuje współwystępowanie bez przypisywania przyczyny', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ...answerModule('M3', 2).slice(0, 8),
    ]
    const report = buildReport(makeSession(responses), 'r-D', '2026-01-01T12:00:00Z')
    const ruleD = report.ruleMatches.find((rule) => rule.ruleId === 'rule-D')
    const cardD = report.educationalCards.find((card) => card.sourceRuleIds.includes('rule-D'))
    expect(ruleD?.usedQuestionIds).toContain('M3Q1')
    expect(cardD?.body).not.toContain('zamiast ADHD')
    expect(cardD?.body).not.toContain('spowodowane traumą')
  })

  it('uwzględnia podaną oś czasu bez zakładania przyczynowości', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M3CTX', 'yes'],
      ...answerModule('M3', 2).slice(0, 8),
    ]
    const session = {
      ...makeSession(responses),
      contextAnswers: { difficultyCourse: 'longstanding' as const, difficultExperiencePeriod: 'adulthood' as const },
    }
    const report = buildReport(session, 'r-D-context', '2026-01-01T12:00:00Z')
    const ruleD = report.ruleMatches.find((rule) => rule.ruleId === 'rule-D')
    const cardD = report.educationalCards.find((card) => card.sourceRuleIds.includes('rule-D'))
    expect(ruleD?.usedQuestionIds).toContain('CTX_DIFFICULTY_COURSE')
    expect(ruleD?.usedQuestionIds).toContain('CTX_EXPERIENCE_PERIOD')
    expect(cardD?.body).toContain('warto omówić razem z osią czasu trudności')
  })
})

describe('buildReport — Reguła E (powtarzanie i możliwy kontekst)', () => {
  it('łączy motywy opisowo i nie rozstrzyga OCD versus ASD', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M4', 2).slice(0, 8),
      ...answerModule('M5', 2).slice(4, 8),
    ]
    const report = buildReport(makeSession(responses), 'r-E', '2026-01-01T12:00:00Z')
    const ruleE = report.ruleMatches.find((rule) => rule.ruleId === 'rule-E')
    const cardE = report.educationalCards.find((card) => card.sourceRuleIds.includes('rule-E'))
    expect(ruleE?.usedQuestionIds).toContain('M4Q2')
    expect(ruleE?.usedQuestionIds).toContain('M5Q5')
    expect(cardE?.body).toContain('Motywy mogą się mieszać')
    expect(cardE?.limitations).toContain('nie stwierdza OCD ani autyzmu')
  })

  it('nie pokazuje karty E, gdy brak odpowiedzi o możliwym kontekście', () => {
    const responses = answerModule('M4', 2).slice(0, 8)
    const report = buildReport(makeSession(responses), 'r-E-no-context', '2026-01-01T12:00:00Z')
    expect(report.ruleMatches.some((rule) => rule.ruleId === 'rule-E')).toBe(false)
  })
})

describe('buildReport — Reguła F (brak wspomnień z dzieciństwa)', () => {
  it('dopasowuje regułę F i karta NIE wyklucza ADHD', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'dontknow'],
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-F', '2026-01-01T12:00:00Z')
    const ruleF = report.ruleMatches.find((r) => r.ruleId === 'rule-F')
    expect(ruleF).toBeDefined()
    const cardF = report.educationalCards.find((c) => c.sourceRuleIds.includes('rule-F'))
    expect(cardF?.body).not.toContain('wyklucza ADHD')
    expect(cardF?.limitations).toContain('nie wyklucza ADHD')
  })
})

describe('buildReport — Reguła H (mało częstych odpowiedzi)', () => {
  it('dopasowuje regułę H i karta NIE mówi "jesteś zdrowy"', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 0).slice(0, 8), // wszystkie 0
      ...answerModule('M2', 0).slice(0, 8),
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-H', '2026-01-01T12:00:00Z')
    const ruleH = report.ruleMatches.find((r) => r.ruleId === 'rule-H')
    expect(ruleH).toBeDefined()
    const cardH = report.educationalCards.find((c) => c.sourceRuleIds.includes('rule-H'))
    expect(cardH?.body).not.toContain('jesteś zdrowy')
    expect(cardH?.body).not.toContain('nie masz trudności')
    expect(cardH?.body).toMatch(/konsultac/)
  })

  it('nie stosuje opisu o małej częstotliwości przy niewystarczających danych', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 0).slice(0, 7),
      ...answerModule('M2', 0).slice(0, 7),
    ]
    const report = buildReport(makeSession(responses), 'r-H-partial', '2026-01-01T12:00:00Z')
    expect(report.ruleMatches.some((rule) => rule.ruleId === 'rule-H')).toBe(false)
  })
})

describe('buildReport — Reguły G i I (wpływ na funkcjonowanie)', () => {
  it('Reguła G uwzględnia tylko podany wpływ i pokazuje jego obszar', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ...answerModule('M2', 2).slice(0, 8),
      ...answerModule('M4', 2).slice(0, 8),
    ]
    const session = {
      ...makeSession(responses),
      contextAnswers: { functionalImpact: { relationships: 'some' as const } },
    }
    const report = buildReport(session, 'r-G', '2026-01-01T12:00:00Z')
    const ruleG = report.ruleMatches.find((rule) => rule.ruleId === 'rule-G')
    const cardG = report.educationalCards.find((card) => card.sourceRuleIds.includes('rule-G'))
    expect(ruleG?.usedQuestionIds).toContain('CTX_IMPACT_RELATIONSHIPS')
    expect(cardG?.body).toContain('relacji')
  })

  it('Reguła I proponuje omówienie dużego wpływu niezależnie od liczników', () => {
    const responses = answerModule('M1', 0).slice(0, 8)
    const session = {
      ...makeSession(responses),
      contextAnswers: { functionalImpact: { work: 'significant' as const } },
    }
    const report = buildReport(session, 'r-I', '2026-01-01T12:00:00Z')
    const ruleI = report.ruleMatches.find((rule) => rule.ruleId === 'rule-I')
    const cardI = report.educationalCards.find((card) => card.sourceRuleIds.includes('rule-I'))
    expect(ruleI?.usedQuestionIds).toContain('CTX_IMPACT_WORK')
    expect(cardI?.body).toContain('niezależnie od liczników')
    expect(cardI?.body).not.toContain('diagnoza')
  })

  it('nie dopasowuje reguły I bez jawnie wskazanego dużego wpływu', () => {
    const session = makeSession(answerModule('M1', 0).slice(0, 8))
    const report = buildReport(session, 'r-I-no-impact', '2026-01-01T12:00:00Z')
    expect(report.ruleMatches.some((rule) => rule.ruleId === 'rule-I')).toBe(false)
  })

  it('zachowuje pierwszy temat wybrany przez użytkownika', () => {
    const session = {
      ...makeSession([]),
      contextAnswers: { preferredFirstTopic: 'worry' as const },
    }
    const report = buildReport(session, 'r-choice', '2026-01-01T12:00:00Z')
    expect(report.consultationTopics[0]?.id).toBe('topic-user-choice')
    expect(report.consultationTopics[0]?.description).toContain('zamartwianie')
  })

  it('nie raportuje ukrytego okresu doświadczenia po zmianie odpowiedzi M3CTX', () => {
    const session = {
      ...makeSession([['M3CTX', 'no']]),
      contextAnswers: { difficultExperiencePeriod: 'adulthood' as const },
    }
    const report = buildReport(session, 'r-branch', '2026-01-01T12:00:00Z')
    expect(report.contextAnswers.difficultExperiencePeriod).toBeUndefined()
  })
})

describe('buildReport — deduplikacja i stabilna kolejność kart', () => {
  it('nie duplikuje kart', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'yes'],
      ...answerModule('M2', 2).slice(0, 8),
      ...answerModule('M3', 2).slice(0, 8),
      ...answerModule('M4', 2).slice(0, 8),
      ...answerModule('M5', 2),
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-dedup', '2026-01-01T12:00:00Z')
    const cardIds = report.educationalCards.map((c) => c.cardId)
    const uniqueIds = new Set(cardIds)
    expect(cardIds.length).toBe(uniqueIds.size)
  })

  it('maksymalnie 3 karty są isExpanded po budowaniu', () => {
    const responses: Array<[string, number | string]> = [
      ...answerModule('M1', 2).slice(0, 8),
      ['M1Q10', 'yes'],
      ...answerModule('M2', 2).slice(0, 8),
      ...answerModule('M3', 2).slice(0, 8),
      ...answerModule('M4', 2).slice(0, 8),
      ...answerModule('M5', 2),
    ]
    const session = makeSession(responses)
    const report = buildReport(session, 'r-expanded', '2026-01-01T12:00:00Z')
    const expandedCount = report.educationalCards.filter((c) => c.isExpanded).length
    expect(expandedCount).toBeLessThanOrEqual(3)
  })
})

describe('buildReport — M5 jako dwa oddzielne obszary', () => {
  it('raport zawiera osobne DomainSummary dla M5_mood i M5_worry', () => {
    const session = makeSession([['M5Q1', 2]])
    const report = buildReport(session, 'r-m5', '2026-01-01T12:00:00Z')
    const areas = report.domainSummaries.map((s) => s.area)
    expect(areas).toContain('M5_mood')
    expect(areas).toContain('M5_worry')
    // Muszą być oddzielne
    const mood = report.domainSummaries.find((s) => s.area === 'M5_mood')!
    const worry = report.domainSummaries.find((s) => s.area === 'M5_worry')!
    expect(mood.area).not.toBe(worry.area)
  })
})

describe('buildReport — pominięty moduł', () => {
  it('skipped moduł daje completeness=skipped i nie wpływa na inne obszary', () => {
    const session = {
      ...makeSession([['M1Q1', 2]]),
      skippedModules: ['M3' as const],
    }
    const report = buildReport(session, 'r-skip', '2026-01-01T12:00:00Z')
    const m3 = report.domainSummaries.find((s) => s.area === 'M3_stress')!
    expect(m3.completeness).toBe('skipped')
    // M1 nie jest dotknięty
    const m1 = report.domainSummaries.find((s) => s.area === 'M1_attention')!
    expect(m1.completeness).not.toBe('skipped')
  })
})

describe('buildReport — tematy konsultacji', () => {
  it('zawiera 3–5 tematów', () => {
    const session = makeSession([['M1Q1', 2]])
    const report = buildReport(session, 'r-topics', '2026-01-01T12:00:00Z')
    expect(report.consultationTopics.length).toBeGreaterThanOrEqual(3)
    expect(report.consultationTopics.length).toBeLessThanOrEqual(5)
  })
})
