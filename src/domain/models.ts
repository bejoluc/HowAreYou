import { z } from 'zod'

// ─── Enumerations ────────────────────────────────────────────────────────────

export const ModuleIdSchema = z.enum(['M1', 'M2', 'M3', 'M4', 'M5'])
export type ModuleId = z.infer<typeof ModuleIdSchema>

export const QuestionKindSchema = z.enum([
  'frequency',    // 0-3 scale
  'context',      // categorical, unscored
  'multiselect',  // multiple choice, unscored
  'yesno',        // yes/no/dontknow/skip, unscored
])
export type QuestionKind = z.infer<typeof QuestionKindSchema>

export const SourceTypeSchema = z.enum(['original_draft', 'adapted', 'standardized'])
export type SourceType = z.infer<typeof SourceTypeSchema>

export const ReviewStatusSchema = z.enum(['pending', 'approved', 'rejected'])
export type ReviewStatus = z.infer<typeof ReviewStatusSchema>

export const DomainTagSchema = z.enum([
  'attention', 'impulsivity', 'hyperactivity', 'planning', 'working_memory',
  'social', 'masking', 'sensory', 'routine', 'special_interests',
  'reexperiencing', 'avoidance', 'hyperarousal', 'dissociation', 'emotion_regulation',
  'intrusive_thoughts', 'compulsions', 'mental_compulsions', 'certainty',
  'mood', 'anhedonia', 'energy', 'self_worth',
  'worry', 'tension', 'anxiety',
  'functioning_impact', 'childhood_context', 'timeline',
])
export type DomainTag = z.infer<typeof DomainTagSchema>

// ─── Question Definition ──────────────────────────────────────────────────────

export const QuestionOptionSchema = z.object({
  value: z.union([z.number(), z.string()]),
  label: z.string(),
  isSkip: z.boolean().optional(),
  isDontKnow: z.boolean().optional(),
  isNA: z.boolean().optional(),
})
export type QuestionOption = z.infer<typeof QuestionOptionSchema>

export const VisibilityConditionSchema = z.object({
  questionId: z.string(),
  requiredValues: z.array(z.union([z.number(), z.string()])),
})
export type VisibilityCondition = z.infer<typeof VisibilityConditionSchema>

export const QuestionDefinitionSchema = z.object({
  id: z.string(),
  moduleId: ModuleIdSchema,
  version: z.string(),
  kind: QuestionKindSchema,
  text: z.string(),
  timeframe: z.string().optional(),
  helpText: z.string().optional(),
  options: z.array(QuestionOptionSchema),
  domainTags: z.array(DomainTagSchema),
  sourceType: SourceTypeSchema,
  reviewStatus: ReviewStatusSchema,
  isScored: z.boolean(),
  visibilityCondition: VisibilityConditionSchema.optional(),
  allowSkip: z.boolean().default(true),
})
export type QuestionDefinition = z.infer<typeof QuestionDefinitionSchema>

export const ModuleDefinitionSchema = z.object({
  id: ModuleIdSchema,
  version: z.string(),
  title: z.string(),
  description: z.string(),
  timeframe: z.string(),
  canSkipEntireModule: z.boolean().default(false),
  questions: z.array(QuestionDefinitionSchema),
})
export type ModuleDefinition = z.infer<typeof ModuleDefinitionSchema>

export const QuestionnaireDefinitionSchema = z.object({
  schemaVersion: z.string(),
  questionnaireVersion: z.string(),
  rulesVersion: z.string(),
  reportTemplateVersion: z.string(),
  createdAt: z.string(),
  modules: z.array(ModuleDefinitionSchema),
})
export type QuestionnaireDefinition = z.infer<typeof QuestionnaireDefinitionSchema>

// ─── Response Values ──────────────────────────────────────────────────────────

export const FrequencyValueSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
])
export type FrequencyValue = z.infer<typeof FrequencyValueSchema>

export const SpecialValueSchema = z.enum(['skip', 'dontknow', 'na'])
export type SpecialValue = z.infer<typeof SpecialValueSchema>

export const ImpactLevelSchema = z.enum([
  'none',
  'some',
  'significant',
  'dontknow',
  'skip',
])
export type ImpactLevel = z.infer<typeof ImpactLevelSchema>

export const ContextChoiceSchema = z.enum([
  'yes',
  'no',
  'unsure',
  'skip',
])
export type ContextChoice = z.infer<typeof ContextChoiceSchema>

export const DifficultyCourseSchema = z.enum([
  'longstanding',
  'periodic',
  'changed_after_experience',
  'mixed_or_varies',
  'unsure',
  'skip',
])
export type DifficultyCourse = z.infer<typeof DifficultyCourseSchema>

export const ExperiencePeriodSchema = z.enum([
  'childhood',
  'adolescence',
  'adulthood',
  'ongoing',
  'unsure',
  'skip',
])
export type ExperiencePeriod = z.infer<typeof ExperiencePeriodSchema>

export const LoadContextSchema = z.enum([
  'sleep',
  'shift_work',
  'overload',
  'illness',
  'treatment_change',
  'none',
  'unsure',
  'skip',
])
export type LoadContext = z.infer<typeof LoadContextSchema>

export const ResponseValueSchema = z.union([
  FrequencyValueSchema,
  SpecialValueSchema,
  z.string(),         // yesno / context categorical
  z.array(z.string()), // multiselect
])
export type ResponseValue = z.infer<typeof ResponseValueSchema>

export const ResponseStateSchema = z.enum([
  'answered',
  'skipped',
  'not_shown',  // hidden by branch condition
  'pending',    // not yet reached
])
export type ResponseState = z.infer<typeof ResponseStateSchema>

export const QuestionResponseSchema = z.object({
  questionId: z.string(),
  value: ResponseValueSchema.optional(),
  state: ResponseStateSchema,
  answeredAt: z.string().optional(), // ISO timestamp
})
export type QuestionResponse = z.infer<typeof QuestionResponseSchema>

// ─── Supplemental context answers ────────────────────────────────────────────

export const ContextAnswersSchema = z.object({
  preferredFirstTopic: z.enum([
    'attention', 'social_sensory', 'stress', 'intrusive', 'mood', 'worry', 'general', 'skip',
  ]).optional(),
  socialSensoryHistory: ContextChoiceSchema.optional(),
  difficultyCourse: DifficultyCourseSchema.optional(),
  difficultExperiencePeriod: ExperiencePeriodSchema.optional(),
  functionalImpact: z.object({
    work: ImpactLevelSchema.optional(),
    home: ImpactLevelSchema.optional(),
    relationships: ImpactLevelSchema.optional(),
    dailyTasks: ImpactLevelSchema.optional(),
  }).optional(),
  sleepOrLoadContext: z.array(LoadContextSchema).optional(),
})
export type ContextAnswers = z.infer<typeof ContextAnswersSchema>

// ─── Session ──────────────────────────────────────────────────────────────────

export const AssessmentSessionSchema = z.object({
  sessionId: z.string(),
  questionnaireVersion: z.string(),
  rulesVersion: z.string(),
  schemaVersion: z.string(),
  startedAt: z.string(),
  lastActiveAt: z.string(),
  currentQuestionIndex: z.number().int().nonnegative(),
  responses: z.array(QuestionResponseSchema),
  skippedModules: z.array(ModuleIdSchema),
  contextAnswers: ContextAnswersSchema.default({}),
  persistToStorage: z.boolean().default(false),
  consentedAt: z.string().optional(),
})
export type AssessmentSession = z.infer<typeof AssessmentSessionSchema>

// ─── Context Answers ──────────────────────────────────────────────────────────

// ─── Domain Summary ───────────────────────────────────────────────────────────

export const DomainAreaSchema = z.enum([
  'M1_attention',
  'M2_social',
  'M3_stress',
  'M4_intrusive',
  'M5_mood',
  'M5_worry',
])
export type DomainArea = z.infer<typeof DomainAreaSchema>

export const CompletenessStatusSchema = z.enum([
  'sufficient',   // >= ceil(0.8 * scored questions)
  'insufficient', // < threshold but > 0
  'no_data',      // 0 numerical answers
  'skipped',      // entire module skipped
])
export type CompletenessStatus = z.infer<typeof CompletenessStatusSchema>

export const DomainSummarySchema = z.object({
  area: DomainAreaSchema,
  moduleId: ModuleIdSchema,
  totalScoredQuestions: z.number().int(),
  answeredCount: z.number().int(),
  skippedCount: z.number().int(),
  dontKnowCount: z.number().int(),
  notApplicableCount: z.number().int(),
  missingCount: z.number().int(),
  highFrequencyCount: z.number().int(), // responses 2 or 3
  completeness: CompletenessStatusSchema,
  completenessThreshold: z.number().int(),
  highlightedDifficulties: z.array(z.string()), // text of high-freq questions
  timeframe: z.string(),
})
export type DomainSummary = z.infer<typeof DomainSummarySchema>

// ─── Rules ────────────────────────────────────────────────────────────────────

export const RuleMatchSchema = z.object({
  ruleId: z.string(),
  version: z.string(),
  templateId: z.string(),
  usedQuestionIds: z.array(z.string()),
  matchReason: z.string(),
  limitations: z.string(),
  priority: z.number().int(),
})
export type RuleMatch = z.infer<typeof RuleMatchSchema>

// ─── Report ───────────────────────────────────────────────────────────────────

export const ConsultationTopicSchema = z.object({
  id: z.string(),
  title: z.string(),
  description: z.string(),
  sourceAreas: z.array(DomainAreaSchema),
})
export type ConsultationTopic = z.infer<typeof ConsultationTopicSchema>

export const EducationalCardSchema = z.object({
  cardId: z.string(),
  title: z.string(),
  body: z.string(),
  whyYouSeeThis: z.string(),
  limitations: z.string(),
  sourceRuleIds: z.array(z.string()),
  isExpanded: z.boolean().default(false),
})
export type EducationalCard = z.infer<typeof EducationalCardSchema>

export const AssessmentReportSchema = z.object({
  reportId: z.string(),
  sessionId: z.string(),
  schemaVersion: z.string(),
  questionnaireVersion: z.string(),
  rulesVersion: z.string(),
  reportTemplateVersion: z.string(),
  generatedAt: z.string(),
  disclaimer: z.string(),
  domainSummaries: z.array(DomainSummarySchema),
  ruleMatches: z.array(RuleMatchSchema),
  educationalCards: z.array(EducationalCardSchema),
  consultationTopics: z.array(ConsultationTopicSchema),
  contextAnswers: ContextAnswersSchema,
  isPartial: z.boolean(),
})
export type AssessmentReport = z.infer<typeof AssessmentReportSchema>

// ─── Auth Contracts (MVP stubs) ───────────────────────────────────────────────

export interface AuthUser {
  readonly id: string
  readonly email: string
}

export interface AuthProvider {
  readonly currentUser: AuthUser | null
  signIn(email: string, password: string): Promise<AuthUser>
  signUp(email: string, password: string): Promise<AuthUser>
  signOut(): Promise<void>
}

export interface SavedAssessmentMeta {
  readonly id: string
  readonly userId: string
  readonly reportId: string
  readonly savedAt: string
  readonly questionnaireVersion: string
  readonly rulesVersion: string
  readonly consentVersion: string
}

export interface ResultRepository {
  /**
   * Save only the report (not raw answers) after explicit user consent.
   * Returns idempotent save — same reportId must not create duplicates.
   */
  saveReport(report: AssessmentReport, consentVersion: string): Promise<SavedAssessmentMeta>
  listMeta(userId: string): Promise<SavedAssessmentMeta[]>
  getReport(userId: string, reportId: string): Promise<AssessmentReport>
  deleteReport(userId: string, reportId: string): Promise<void>
  exportAll(userId: string): Promise<{ meta: SavedAssessmentMeta[]; reports: AssessmentReport[] }>
}
