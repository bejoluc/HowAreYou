import type {
  AssessmentSession,
  QuestionnaireDefinition,
  QuestionResponse,
  DomainSummary,
  RuleMatch,
  EducationalCard,
  ConsultationTopic,
  AssessmentReport,
  ContextAnswers,
} from '@/domain/models'
import { buildDomainSummary, buildM5Summaries, isHighFrequency } from '@/domain/completeness'
import { QUESTIONNAIRE } from '@/content/questionnaire'

/** Wersja reguł — musi być zgodna z questionnaireVersion przy odczycie raportu */
export const RULES_VERSION = '0.1.0'
export const REPORT_TEMPLATE_VERSION = '0.1.0'

export const DISCLAIMER =
  'To podsumowanie Twoich odpowiedzi w autorskim kwestionariuszu. ' +
  'Nie jest diagnozą ani zwalidowanym testem diagnostycznym. ' +
  'Różne trudności mogą się nakładać, a ich przyczyny wymagają indywidualnej oceny. ' +
  'Raport może pomóc przygotować się do rozmowy ze specjalistą.'

/** Zbiór odpowiedzi jako mapa id → response */
function buildResponseMap(responses: QuestionResponse[]): Map<string, QuestionResponse> {
  return new Map(responses.map((r) => [r.questionId, r]))
}

/** Sprawdza, czy obszar ma co najmniej N odpowiedzi wysokich i kompletność 'sufficient' */
function hasHighFreq(summary: DomainSummary, minCount = 2): boolean {
  return summary.completeness === 'sufficient' && summary.highFrequencyCount >= minCount
}

// ─── Reguły A–I (deterministyczne, bez LLM, bez sieci, bez losowości) ─────────

type RuleInput = {
  summaries: Map<string, DomainSummary>
  responseMap: Map<string, QuestionResponse>
  questionnaire: QuestionnaireDefinition
  contextAnswers: ContextAnswers
}

interface RuleResult {
  match: boolean
  ruleMatch?: RuleMatch
  card?: EducationalCard
  topic?: ConsultationTopic
}

function getResponseValue(
  responseMap: Map<string, QuestionResponse>,
  questionId: string,
): QuestionResponse['value'] | undefined {
  return responseMap.get(questionId)?.value
}

function highFrequencyIdsForModules(input: RuleInput, moduleIds: string[]): string[] {
  return input.questionnaire.modules
    .filter((module) => moduleIds.includes(module.id))
    .flatMap((module) => module.questions)
    .filter((question) => question.isScored)
    .filter((question) => isHighFrequency(getResponseValue(input.responseMap, question.id)))
    .map((question) => question.id)
}

function highFrequencyIdsForQuestions(input: RuleInput, questionIds: string[]): string[] {
  return questionIds.filter((id) => isHighFrequency(getResponseValue(input.responseMap, id)))
}

function questionIdsForArea(input: RuleInput, area: DomainSummary['area'], highOnly = false): string[] {
  const moduleId = area.startsWith('M5_') ? 'M5' : area.slice(0, 2)
  const moodIds = new Set(['M5Q1', 'M5Q2', 'M5Q3', 'M5Q4'])
  const worryIds = new Set(['M5Q5', 'M5Q6', 'M5Q7', 'M5Q8'])
  return input.questionnaire.modules
    .find((module) => module.id === moduleId)?.questions
    .filter((question) => question.isScored)
    .filter((question) => area !== 'M5_mood' || moodIds.has(question.id))
    .filter((question) => area !== 'M5_worry' || worryIds.has(question.id))
    .filter((question) => {
      const value = getResponseValue(input.responseMap, question.id)
      return highOnly ? isHighFrequency(value) : typeof value === 'number' && value >= 0 && value <= 3
    })
    .map((question) => question.id) ?? []
}

function reportedImpactIds(context: ContextAnswers, significantOnly = false): string[] {
  const ids: Record<string, string> = {
    work: 'CTX_IMPACT_WORK',
    home: 'CTX_IMPACT_HOME',
    relationships: 'CTX_IMPACT_RELATIONSHIPS',
    dailyTasks: 'CTX_IMPACT_DAILY_TASKS',
  }
  return Object.entries(context.functionalImpact ?? {})
    .filter(([, value]) => significantOnly
      ? value === 'significant'
      : value === 'some' || value === 'significant')
    .map(([key]) => ids[key]!)
}

function impactAreaLabels(context: ContextAnswers): string[] {
  const labels: Record<string, string> = {
    work: 'pracy lub nauki',
    home: 'domu',
    relationships: 'relacji',
    dailyTasks: 'codziennych obowiązków',
  }
  return Object.entries(context.functionalImpact ?? {})
    .filter(([, value]) => value === 'some' || value === 'significant')
    .map(([key]) => labels[key]!)
}

/** Reguła A: Trudności uwagowe + dzieciństwo + nastrój/lęk */
function ruleA(input: RuleInput): RuleResult {
  const { summaries, responseMap } = input
  const m1 = summaries.get('M1_attention')
  const m5mood = summaries.get('M5_mood')
  const m5worry = summaries.get('M5_worry')
  const childhoodAnswer = getResponseValue(responseMap, 'M1Q10')

  const moodIsHigh = m5mood !== undefined && hasHighFreq(m5mood)
  const worryIsHigh = m5worry !== undefined && hasHighFreq(m5worry)

  if (
    m1 &&
    hasHighFreq(m1) &&
    childhoodAnswer === 'yes' &&
    (moodIsHigh || worryIsHigh)
  ) {
    const m5Ids = [
      ...(moodIsHigh ? highFrequencyIdsForQuestions(input, ['M5Q1', 'M5Q2', 'M5Q3', 'M5Q4']) : []),
      ...(worryIsHigh ? highFrequencyIdsForQuestions(input, ['M5Q5', 'M5Q6', 'M5Q7', 'M5Q8']) : []),
    ]
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-A',
      version: RULES_VERSION,
      templateId: 'tpl-overlap-attention-childhood-mood',
      usedQuestionIds: [
        ...highFrequencyIdsForQuestions(input, ['M1Q1', 'M1Q2', 'M1Q3', 'M1Q4', 'M1Q5', 'M1Q6', 'M1Q7', 'M1Q8', 'M1Q9']),
        'M1Q10',
        ...m5Ids,
      ],
      matchReason:
        'Zaznaczono trudności uwagowe oraz odpowiedź „tak" na pytanie o podobne trudności w dzieciństwie, ' +
        'oraz często lub bardzo często zaznaczono trudności w obszarze nastroju lub zamartwiania.',
      limitations:
        'Formularz nie ustala przyczyny trudności ani ich kolejności. ' +
        'Wymagana indywidualna ocena specjalisty.',
      priority: 10,
    }
    const card: EducationalCard = {
      cardId: 'card-A',
      title: 'Uwaga, dzieciństwo i nastrój',
      body:
        'Opisujesz trudności z uwagą obecne także wcześniej oraz aktualne obciążenie nastroju lub zamartwianiem. ' +
        'Warto omówić oba obszary. Formularz nie ustala ich przyczyny ani kolejności.',
      whyYouSeeThis:
        'W odpowiedziach często lub bardzo często wskazano trudności z uwagą, podobne trudności w dzieciństwie oraz trudności z nastrojem lub zamartwianiem.',
      limitations:
        'Formularz nie określa, który obszar jest pierwotny, ani nie wyklucza żadnych przyczyn. ' +
        'Nie jest narzędziem diagnostycznym.',
      sourceRuleIds: ['rule-A'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła B: Trudności uwagowe + niedawna zmiana + nastrój/lęk */
function ruleB(input: RuleInput): RuleResult {
  const { summaries, responseMap } = input
  const m1 = summaries.get('M1_attention')
  const m5mood = summaries.get('M5_mood')
  const m5worry = summaries.get('M5_worry')
  const timelineAnswer = getResponseValue(responseMap, 'M5Q9')

  const moodIsHigh = m5mood !== undefined && hasHighFreq(m5mood)
  const worryIsHigh = m5worry !== undefined && hasHighFreq(m5worry)

  if (
    m1 &&
    hasHighFreq(m1) &&
    timelineAnswer === 'worse_recent' &&
    (moodIsHigh || worryIsHigh)
  ) {
    const moodQuestionIds = moodIsHigh ? ['M5Q1', 'M5Q2', 'M5Q3', 'M5Q4'] : []
    const worryQuestionIds = worryIsHigh ? ['M5Q5', 'M5Q6', 'M5Q7', 'M5Q8'] : []
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-B',
      version: RULES_VERSION,
      templateId: 'tpl-attention-recent-change',
      usedQuestionIds: [
        ...highFrequencyIdsForQuestions(input, ['M1Q1', 'M1Q2', 'M1Q3', 'M1Q4', 'M1Q5', 'M1Q6', 'M1Q7', 'M1Q8', 'M1Q9']),
        'M5Q9',
        ...highFrequencyIdsForQuestions(input, [...moodQuestionIds, ...worryQuestionIds]),
      ],
      matchReason:
        'Zaznaczono trudności uwagowe oraz że koncentracja wyraźnie pogorszyła się w ostatnim czasie, ' +
        'przy równoczesnych, często lub bardzo często zaznaczanych trudnościach z nastrojem lub zamartwianiem.',
      limitations:
        'Pogorszenie koncentracji może mieć wiele przyczyn, w tym stan zdrowia, obciążenie lub zmiany leczenia. ' +
        'Formularz nie wyklucza ADHD ani żadnej innej przyczyny.',
      priority: 9,
    }
    const card: EducationalCard = {
      cardId: 'card-B',
      title: 'Zmiany koncentracji i nastrój',
      body:
        'Warto omówić, co zmieniło się w okresie pogorszenia koncentracji, ' +
        'w tym samopoczucie, sen i obciążenie. ' +
        'Formularz nie wyklucza żadnej przyczyny tych trudności.',
      whyYouSeeThis:
        'Opisujesz wyraźne pogorszenie koncentracji w ostatnim czasie ' +
        'przy równoczesnych trudnościach z nastrojem lub zamartwianiem.',
      limitations:
        'Pogorszenie koncentracji może mieć wiele przyczyn. ' +
        'Wymagana ocena specjalisty.',
      sourceRuleIds: ['rule-B'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła C: Trudności uwagowe + społeczne/sensoryczne */
function ruleC(input: RuleInput): RuleResult {
  const { summaries } = input
  const m1 = summaries.get('M1_attention')
  const m2 = summaries.get('M2_social')

  if (m1 && hasHighFreq(m1) && m2 && hasHighFreq(m2)) {
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-C',
      version: RULES_VERSION,
      templateId: 'tpl-attention-social-sensory',
      usedQuestionIds: [...highFrequencyIdsForModules(input, ['M1', 'M2'])],
      matchReason:
        'Zaznaczono trudności uwagowe oraz trudności w obszarze relacji, ' +
        'przewidywalności lub reakcji sensorycznych.',
      limitations:
        'Nakładanie się trudności uwagowych i społeczno-sensorycznych jest opisowe, ' +
        'nie diagnostyczne. Formularz nie wykrywa AuDHD ani żadnego innego rozpoznania.',
      priority: 8,
    }
    const card: EducationalCard = {
      cardId: 'card-C',
      title: 'Uwaga i kontakty społeczne / bodźce',
      body:
        'Zgłaszasz trudności zarówno z uwagą i organizacją, jak i w obszarze relacji, ' +
        'przewidywalności lub reakcji sensorycznych. ' +
        'Takie trudności mogą się nakładać i wzajemnie na siebie wpływać. ' +
        'Warto opisać je specjaliście. ' +
        'Formularz nie stwierdza współwystępowania żadnych rozpoznań.',
      whyYouSeeThis:
        'W odpowiedziach często lub bardzo często wskazano trudności z uwagą i organizacją oraz trudności społeczne, sensoryczne lub związane z przewidywalnością.',
      limitations:
        'AuDHD to potoczna nazwa na współwystępowanie ADHD i autyzmu — ' +
        'nie jest to wynik możliwy do ustalenia tym formularzem. ' +
        'Wymagana diagnoza specjalisty.',
      sourceRuleIds: ['rule-C'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła D: Trudności uwagowe + reakcje stresowe */
function ruleD(input: RuleInput): RuleResult {
  const { summaries } = input
  const m1 = summaries.get('M1_attention')
  const m3 = summaries.get('M3_stress')

  if (m1 && hasHighFreq(m1) && m3 && hasHighFreq(m3)) {
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-D',
      version: RULES_VERSION,
      templateId: 'tpl-attention-stress',
      usedQuestionIds: [
        ...highFrequencyIdsForModules(input, ['M1', 'M3']),
        ...(input.contextAnswers.difficultyCourse ? ['CTX_DIFFICULTY_COURSE'] : []),
        ...(input.contextAnswers.difficultExperiencePeriod ? ['CTX_EXPERIENCE_PERIOD'] : []),
      ],
      matchReason:
        'Zaznaczono trudności uwagowe oraz trudności w obszarze reakcji na trudne doświadczenia.',
      limitations:
        'Formularz nie rozstrzyga, czy trudności uwagowe wynikają z reakcji stresowych. ' +
        'Oba obszary wymagają osobnej oceny.',
      priority: 7,
    }
    const card: EducationalCard = {
      cardId: 'card-D',
      title: 'Uwaga i reakcje na trudne doświadczenia',
      body:
        'Zgłaszasz trudności z uwagą oraz reakcje, które mogą wiązać się z trudnymi przeżyciami. ' +
        'Oba obszary mogą współwystępować i wzajemnie na siebie wpływać. ' +
        'Formularz nie określa, który z nich jest pierwotny, ' +
        'ani nie wyklucza ADHD czy innych przyczyn. ' +
        ((input.contextAnswers.difficultyCourse && input.contextAnswers.difficultyCourse !== 'skip' && input.contextAnswers.difficultyCourse !== 'unsure') || input.contextAnswers.difficultExperiencePeriod
          ? 'Podany przebieg lub okres trudnego doświadczenia warto omówić razem z osią czasu trudności.'
          : ''),
      whyYouSeeThis:
        'Zaznaczyłeś/aś często lub bardzo często w obszarze uwagi ' +
        'oraz w obszarze reakcji na trudne doświadczenia.',
      limitations:
        'Formularz nie stwierdza, że trudności uwagowe są „spowodowane traumą". ' +
        'Wymagana indywidualna ocena.',
      sourceRuleIds: ['rule-D'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła E: Powtarzanie/sprawdzanie + lęk vs potrzeba przewidywalności/bodźce */
function ruleE(input: RuleInput): RuleResult {
  const { summaries, responseMap } = input
  const m4 = summaries.get('M4_intrusive')
  const m2 = summaries.get('M2_social')
  const m5worry = summaries.get('M5_worry')

  const checkingHigh = isHighFrequency(getResponseValue(responseMap, 'M4Q2'))
  const ritualHigh = isHighFrequency(getResponseValue(responseMap, 'M4Q3'))
  const routineHigh = isHighFrequency(getResponseValue(responseMap, 'M2Q4'))
  const sensoryHigh = isHighFrequency(getResponseValue(responseMap, 'M2Q5'))

  if (
    m4 &&
    hasHighFreq(m4) &&
    (checkingHigh || ritualHigh) &&
    ((m5worry && hasHighFreq(m5worry)) || (m2 && hasHighFreq(m2) && (routineHigh || sensoryHigh)))
  ) {
    const usedQuestionIds = [
      ...highFrequencyIdsForModules(input, ['M4']),
      ...(checkingHigh ? ['M4Q2'] : []),
      ...(ritualHigh ? ['M4Q3'] : []),
      ...(m5worry && hasHighFreq(m5worry)
        ? highFrequencyIdsForQuestions(input, ['M5Q5', 'M5Q6', 'M5Q7', 'M5Q8'])
        : []),
      ...(routineHigh ? ['M2Q4'] : []),
      ...(sensoryHigh ? ['M2Q5'] : []),
    ]
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-E',
      version: RULES_VERSION,
      templateId: 'tpl-compulsions-overlap',
      usedQuestionIds: [...new Set(usedQuestionIds)],
      matchReason:
        'Zaznaczono powtarzane czynności lub sprawdzanie wraz z lękiem ' +
        'lub potrzebą przewidywalności i reakcjami sensorycznymi.',
      limitations:
        'Formularz nie rozstrzyga, czy powtarzane czynności wynikają z OCD czy z innych potrzeb. ' +
        'Motywy mogą się mieszać.',
      priority: 8,
    }
    const card: EducationalCard = {
      cardId: 'card-E',
      title: 'Powtarzane czynności i ich możliwe tło',
      body:
        'Opisujesz powtarzane czynności lub sprawdzanie, które mogą mieć różne źródła — ' +
        'lęk, potrzeba pewności, potrzeba przewidywalności, reakcje sensoryczne. ' +
        'Motywy mogą się mieszać. ' +
        'Formularz nie rozstrzyga ich przyczyny.',
      whyYouSeeThis:
        'Zaznaczyłeś/aś często lub bardzo często powtarzane czynności lub sprawdzanie ' +
        'przy równoczesnych trudnościach z zamartwianiem lub potrzebą rutyny.',
      limitations:
        'Formularz nie stwierdza OCD ani autyzmu. ' +
        'Wymagana ocena specjalisty, który uwzględni pełny kontekst.',
      sourceRuleIds: ['rule-E'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła F: Brak informacji o dzieciństwie */
function ruleF(input: RuleInput): RuleResult {
  const { summaries, responseMap } = input
  const m1 = summaries.get('M1_attention')
  const childhoodAnswer = getResponseValue(responseMap, 'M1Q10')

  if (m1 && hasHighFreq(m1) && childhoodAnswer === 'dontknow') {
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-F',
      version: RULES_VERSION,
      templateId: 'tpl-no-childhood-memory',
      usedQuestionIds: [
        ...highFrequencyIdsForQuestions(input, ['M1Q1', 'M1Q2', 'M1Q3', 'M1Q4', 'M1Q5', 'M1Q6', 'M1Q7', 'M1Q8', 'M1Q9']),
        'M1Q10',
      ],
      matchReason:
        'Zaznaczono trudności uwagowe, ale brak jest informacji o podobnych trudnościach w dzieciństwie.',
      limitations:
        'Brak wspomnień z dzieciństwa jest informacją, nie wynikiem. ' +
        'Formularz nie wyklucza ani nie potwierdza żadnych przyczyn.',
      priority: 4,
    }
    const card: EducationalCard = {
      cardId: 'card-F',
      title: 'Informacje o dzieciństwie — brak lub niepewność',
      body:
        'Zaznaczyłeś/aś, że nie pamiętasz lub nie wiesz, czy podobne trudności pojawiały się w dzieciństwie. ' +
        'To informacja dla specjalisty — nie jest to wynik, który wyklucza ani potwierdza jakiekolwiek rozpoznanie. ' +
        'Jeśli masz dostęp do dokumentów lub wspomnień z tamtego czasu, możesz je opisać podczas rozmowy.',
      whyYouSeeThis:
        'Opisujesz aktualne trudności uwagowe, ale zaznaczyłeś/aś niepewność co do ich obecności w dzieciństwie.',
      limitations:
        'Brak wspomnień z dzieciństwa nie wyklucza ADHD ani żadnej innej trudności. ' +
        'Wymagana rozmowa ze specjalistą.',
      sourceRuleIds: ['rule-F'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła G: Wiele obszarów z wysoką częstotliwością */
function ruleG(input: RuleInput): RuleResult {
  const { summaries } = input

  const areasSufficient: string[] = []
  for (const [key, s] of summaries.entries()) {
    if (hasHighFreq(s)) areasSufficient.push(key)
  }

  if (areasSufficient.length >= 3) {
    const impactQuestionIds = reportedImpactIds(input.contextAnswers)
    const impactLabels = impactAreaLabels(input.contextAnswers)
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-G',
      version: RULES_VERSION,
      templateId: 'tpl-multiple-areas',
      usedQuestionIds: [
        ...areasSufficient.flatMap((area) => {
          const summary = summaries.get(area)
          return summary ? questionIdsForArea(input, summary.area, true) : []
        }),
        ...impactQuestionIds,
      ],
      matchReason: `Zaznaczono trudności w ${areasSufficient.length} obszarach z wysoką częstotliwością.`,
      limitations:
        'Formularz opisuje trudności, nie diagnozuje wielu chorób. ' +
        'Liczba obszarów nie jest wskaźnikiem nasilenia ani powiązanych rozpoznań.',
      priority: 6,
    }
    const hasImpact = impactLabels.length > 0

    const card: EducationalCard = {
      cardId: 'card-G',
      title: 'Trudności w kilku obszarach',
      body:
        `Zgłaszasz trudności w kilku obszarach jednocześnie. ` +
        (hasImpact
          ? `Opisujesz też wpływ na ${impactLabels.join(', ')}. `
          : '') +
        'Warto omówić wszystkie obszary ze specjalistą, który pomoże określić, ' +
        'jak się ze sobą wiążą i które wymagają uwagi w pierwszej kolejności. ' +
        'Formularz nie stawia rozpoznań.',
      whyYouSeeThis: `W odpowiedziach często lub bardzo często wskazano trudności w ${areasSufficient.length} obszarach.${hasImpact ? ` Wskazano też wpływ na ${impactLabels.join(', ')}.` : ''}`,
      limitations:
        'Liczba obszarów z trudnościami nie odpowiada liczbie rozpoznań. ' +
        'Wymagana indywidualna ocena.',
      sourceRuleIds: ['rule-G'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła H: Mało często zaznaczonych odpowiedzi */
function ruleH(input: RuleInput): RuleResult {
  const { summaries } = input

  const areasWithData = Array.from(summaries.values()).filter((summary) => summary.completeness === 'sufficient')
  const areasWithHighFreq = areasWithData.filter((s) => s.highFrequencyCount >= 2)

  if (areasWithData.length >= 2 && areasWithHighFreq.length === 0) {
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-H',
      version: RULES_VERSION,
      templateId: 'tpl-low-frequency',
      usedQuestionIds: areasWithData.flatMap((summary) => questionIdsForArea(input, summary.area)),
      matchReason:
        'W obszarach z wystarczającą liczbą odpowiedzi rzadziej zaznaczano „często" lub „bardzo często".',
      limitations:
        'Niskie liczniki nie wykluczają trudności ani potrzeby konsultacji.',
      priority: 2,
    }
    const card: EducationalCard = {
      cardId: 'card-H',
      title: 'Rzadziej zaznaczane trudności',
      body:
        'W obszarach z wystarczającą liczbą odpowiedzi rzadziej wskazywano wymienione trudności. ' +
        'Ten opis dotyczy tylko udzielonych odpowiedzi i sam nie rozstrzyga, czy potrzebujesz konsultacji. ' +
        'Jeśli coś cię niepokoi, warto o tym porozmawiać ze specjalistą niezależnie od wyników.',
      whyYouSeeThis:
        'W obszarach z wystarczającą liczbą odpowiedzi nie zaznaczono często lub bardzo często na co najmniej dwóch pytaniach.',
      limitations:
        'Niski wynik w tym formularzu nie oznacza braku trudności ani braku potrzeby konsultacji.',
      sourceRuleIds: ['rule-H'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

/** Reguła I: Znaczny wpływ na życie mimo małej liczby zaznaczonych trudności */
function ruleI(input: RuleInput): RuleResult {
  const { summaries } = input

  const totalHighFreq = Array.from(summaries.values()).reduce(
    (acc, s) => acc + s.highFrequencyCount,
    0,
  )
  const hasSufficientArea = Array.from(summaries.values()).some((summary) => summary.completeness === 'sufficient')
  const significantImpactIds = reportedImpactIds(input.contextAnswers, true)

  if (hasSufficientArea && totalHighFreq <= 3 && significantImpactIds.length > 0) {
    const ruleMatch: RuleMatch = {
      ruleId: 'rule-I',
      version: RULES_VERSION,
      templateId: 'tpl-impact-despite-low-count',
      usedQuestionIds: [
        ...Array.from(summaries.values()).flatMap((summary) => questionIdsForArea(input, summary.area, true)),
        ...significantImpactIds,
      ],
      matchReason:
        'W co najmniej jednym wystarczająco wypełnionym obszarze rzadziej wskazywano trudności, a w kontekście opisano duży wpływ na funkcjonowanie.',
      limitations:
        'Wpływ na życie nie jest proporcjonalny do liczby zaznaczonych trudności. Inne obszary mogą być niepełne lub pominięte.',
      priority: 5,
    }
    const card: EducationalCard = {
      cardId: 'card-I',
      title: 'Wpływ na codzienne funkcjonowanie',
      body:
        'W wypełnionych odpowiedziach stosunkowo rzadko wskazywano trudności, a jednocześnie opisujesz duży wpływ na codzienne funkcjonowanie. ' +
        'Warto omówić ten wpływ ze specjalistą niezależnie od liczników. Inne obszary mogą pozostać niepełne.',
      whyYouSeeThis:
        `Wskazujesz duży wpływ na ${impactAreaLabels(input.contextAnswers).join(', ')} oraz rzadziej zaznaczane trudności w wypełnionym obszarze.`,
      limitations:
        'Liczba zaznaczonych trudności nie jest jedynym wskaźnikiem ich wpływu na życie.',
      sourceRuleIds: ['rule-I'],
      isExpanded: false,
    }
    return { match: true, ruleMatch, card }
  }
  return { match: false }
}

// ─── Budowanie raportu ────────────────────────────────────────────────────────

/**
 * Buduje kompletny raport. Silnik jest czysty:
 * - bez LLM, bez wywołań sieciowych, bez losowości
 * - zegar i sessionId przekazywane jako parametry
 */
export function buildReport(
  session: AssessmentSession,
  reportId: string,
  generatedAt: string,
  contextAnswers: ContextAnswers = session.contextAnswers,
  questionnaire: QuestionnaireDefinition = QUESTIONNAIRE,
): AssessmentReport {
  const responseMap = buildResponseMap(session.responses)
  let reportContextAnswers = contextAnswers
  if (getResponseValue(responseMap, 'M3CTX') !== 'yes' && reportContextAnswers.difficultExperiencePeriod) {
    const activeContext = { ...reportContextAnswers }
    delete activeContext.difficultExperiencePeriod
    reportContextAnswers = activeContext
  }

  // 1. Pobierz moduły
  const moduleMap = new Map(questionnaire.modules.map((m) => [m.id, m]))
  const skippedModules = new Set(session.skippedModules)

  // 2. Buduj DomainSummary dla każdego obszaru
  const m1Module = moduleMap.get('M1')
  const m2Module = moduleMap.get('M2')
  const m3Module = moduleMap.get('M3')
  const m4Module = moduleMap.get('M4')
  const m5Module = moduleMap.get('M5')

  const domainSummaries: DomainSummary[] = []

  if (m1Module) {
    domainSummaries.push(
      buildDomainSummary('M1_attention', 'M1', m1Module.questions, session.responses, m1Module.timeframe, skippedModules.has('M1')),
    )
  }
  if (m2Module) {
    domainSummaries.push(
      buildDomainSummary('M2_social', 'M2', m2Module.questions, session.responses, m2Module.timeframe, skippedModules.has('M2')),
    )
  }
  if (m3Module) {
    domainSummaries.push(
      buildDomainSummary('M3_stress', 'M3', m3Module.questions, session.responses, m3Module.timeframe, skippedModules.has('M3')),
    )
  }
  if (m4Module) {
    domainSummaries.push(
      buildDomainSummary('M4_intrusive', 'M4', m4Module.questions, session.responses, m4Module.timeframe, skippedModules.has('M4')),
    )
  }
  if (m5Module) {
    const [moodSummary, worrySummary] = buildM5Summaries(m5Module, session.responses, skippedModules.has('M5'))
    domainSummaries.push(moodSummary, worrySummary)
  }

  // 3. Mapa podsumowań
  const summaries = new Map(domainSummaries.map((s) => [s.area, s]))

  // 4. Uruchom reguły
  const ruleInput: RuleInput = { summaries, responseMap, questionnaire, contextAnswers: reportContextAnswers }
  const ruleResults = [
    ruleA(ruleInput),
    ruleB(ruleInput),
    ruleC(ruleInput),
    ruleD(ruleInput),
    ruleE(ruleInput),
    ruleF(ruleInput),
    ruleG(ruleInput),
    ruleH(ruleInput),
    ruleI(ruleInput),
  ].filter((r) => r.match)

  // 5. Zbierz dopasowania reguł i karty
  const ruleMatches: RuleMatch[] = []
  const allCards: EducationalCard[] = []

  for (const result of ruleResults) {
    if (result.ruleMatch) ruleMatches.push(result.ruleMatch)
    if (result.card) allCards.push(result.card)
  }

  // 6. Sortuj karty wg priorytetu reguły i deduplikuj
  const seenCardIds = new Set<string>()
  const deduplicatedCards: EducationalCard[] = []

  // Stabilna kolejność wg priority malejąco
  const sortedMatches = [...ruleMatches].sort((a, b) => b.priority - a.priority)
  for (const match of sortedMatches) {
    const card = allCards.find((c) => c.sourceRuleIds.includes(match.ruleId))
    if (card && !seenCardIds.has(card.cardId)) {
      seenCardIds.add(card.cardId)
      deduplicatedCards.push(card)
    }
  }

  // Max 3 rozwinięte, reszta zwinięta
  const finalCards = deduplicatedCards.map((card, idx) => ({
    ...card,
    isExpanded: idx < 3,
  }))

  // 7. Propozycje tematów do konsultacji (3–5 konkretnych)
  const consultationTopics = buildConsultationTopics(domainSummaries, ruleMatches, reportContextAnswers)

  // 8. Sprawdź czy raport jest częściowy
  const isPartial = domainSummaries.some((summary) => summary.completeness !== 'sufficient')

  return {
    reportId,
    sessionId: session.sessionId,
    schemaVersion: questionnaire.schemaVersion,
    questionnaireVersion: questionnaire.questionnaireVersion,
    rulesVersion: questionnaire.rulesVersion,
    reportTemplateVersion: REPORT_TEMPLATE_VERSION,
    generatedAt,
    disclaimer: DISCLAIMER,
    domainSummaries,
    ruleMatches,
    educationalCards: finalCards,
    consultationTopics,
    contextAnswers: reportContextAnswers,
    isPartial,
  }
}

/** Buduje 3–5 konkretnych tematów do rozmowy */
function buildConsultationTopics(
  summaries: DomainSummary[],
  matches: RuleMatch[],
  context: ContextAnswers,
): ConsultationTopic[] {
  const topics: ConsultationTopic[] = []
  const addedAreas = new Set<string>()
  const areaLabels: Record<string, string> = {
    M1_attention: 'trudności z uwagą i organizacją',
    M2_social: 'trudności w obszarze relacji i bodźców',
    M3_stress: 'reakcje na trudne doświadczenia',
    M4_intrusive: 'natrętne myśli i powtarzane czynności',
    M5_mood: 'nastrój',
    M5_worry: 'zamartwianie i niepokój',
  }
  const preferredLabels: Record<string, string> = {
    attention: areaLabels.M1_attention!,
    social_sensory: areaLabels.M2_social!,
    stress: areaLabels.M3_stress!,
    intrusive: areaLabels.M4_intrusive!,
    mood: areaLabels.M5_mood!,
    worry: areaLabels.M5_worry!,
    general: 'ogólne funkcjonowanie',
  }
  const preferredAreas: Record<string, string> = {
    attention: 'M1_attention',
    social_sensory: 'M2_social',
    stress: 'M3_stress',
    intrusive: 'M4_intrusive',
    mood: 'M5_mood',
    worry: 'M5_worry',
  }

  // Preferowany temat użytkownika — zawsze pierwszy
  if (context.preferredFirstTopic && context.preferredFirstTopic !== 'skip') {
    const chosenTopic = context.preferredFirstTopic
    topics.push({
      id: 'topic-user-choice',
      title: 'Temat, który chcesz omówić jako pierwszy',
      description: `Wybrany przez Ciebie pierwszy temat to: ${preferredLabels[chosenTopic] ?? 'ogólne funkcjonowanie'}.`,
      sourceAreas: preferredAreas[chosenTopic] ? [preferredAreas[chosenTopic] as DomainSummary['area']] : [],
    })
    if (preferredAreas[chosenTopic]) addedAreas.add(preferredAreas[chosenTopic]!)
  }

  // Tematy z reguł (wg priorytetu)
  const sortedMatches = [...matches].sort((a, b) => b.priority - a.priority)
  for (const match of sortedMatches) {
    if (topics.length >= 5) break
    if (match.ruleId === 'rule-A') {
      if (!addedAreas.has('attention-childhood')) {
        topics.push({
          id: 'topic-attention-childhood',
          title: 'Trudności uwagowe w perspektywie życia — od dzieciństwa do teraz',
          description:
            'Opisujesz trudności z uwagą obecne w dłuższej perspektywie. ' +
            'Warto omówić, jak wyglądały w różnych etapach życia i jak wpływają dziś.',
          sourceAreas: ['M1_attention'],
        })
        addedAreas.add('attention-childhood')
      }
    } else if (match.ruleId === 'rule-B') {
      if (!addedAreas.has('recent-change')) {
        topics.push({
          id: 'topic-recent-change',
          title: 'Co się zmieniło w ostatnim czasie',
          description:
            'Opisujesz pogorszenie koncentracji. Warto omówić, co mogło wpłynąć na tę zmianę — ' +
            'sen, obciążenie, samopoczucie, inne czynniki.',
          sourceAreas: ['M1_attention', 'M5_mood', 'M5_worry'],
        })
        addedAreas.add('recent-change')
      }
    }
  }

  // Uzupełnij tematami z obszarów z dużą liczbą trudności
  const stableSummaries = [...summaries]
    .filter((s) => s.highFrequencyCount >= 2 && s.completeness === 'sufficient')

  for (const s of stableSummaries) {
    if (topics.length >= 5) break
    const areaKey = s.area
    if (addedAreas.has(areaKey)) continue
    addedAreas.add(areaKey)

    topics.push({
      id: `topic-${areaKey}`,
      title: `Trudności: ${areaLabels[areaKey] ?? areaKey}`,
      description: `Często lub bardzo często zaznaczono ${s.highFrequencyCount} z ${s.answeredCount} udzielonych odpowiedzi w tym obszarze. Warto opisać je specjaliście.`,
      sourceAreas: [s.area],
    })
  }

  // Uzupełnij do trzech konkretnych, neutralnych tematów bez wnioskowania o rozpoznaniu.
  const impactLabels = impactAreaLabels(context)
  const suggestedTopics: ConsultationTopic[] = [
    {
      id: 'topic-everyday-examples',
      title: 'Przykłady z codzienności',
      description: 'Możesz przygotować jedną lub dwie sytuacje, w których zauważasz trudność, oraz to, co wtedy pomaga lub przeszkadza.',
      sourceAreas: [],
    },
    {
      id: 'topic-functional-impact',
      title: 'Wpływ na codzienne funkcjonowanie',
      description: impactLabels.length > 0
        ? `Możesz omówić wskazany wpływ na ${impactLabels.join(', ')}.`
        : 'Możesz omówić, czy trudności wpływają na pracę lub naukę, dom, relacje albo codzienne obowiązki.',
      sourceAreas: [],
    },
    {
      id: 'topic-course-over-time',
      title: 'Przebieg trudności w czasie',
      description: 'Możesz omówić, kiedy trudności się pojawiają lub zmieniają. Niepełne wspomnienia też są ważną informacją.',
      sourceAreas: [],
    },
  ]
  for (const topic of suggestedTopics) {
    if (topics.length >= 3) break
    if (!topics.some((existing) => existing.id === topic.id)) topics.push(topic)
  }

  return topics.slice(0, 5)
}
