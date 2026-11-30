import type {
  AssessmentSession,
  QuestionResponse,
  ResponseValue,
  ModuleId,
  ContextAnswers,
} from '@/domain/models'
import { QUESTIONNAIRE } from '@/content/questionnaire'

/** Buduje pustą sesję z unikalnym ID i zegarem przekazanymi jako parametry */
export function createEmptySession(sessionId: string, startedAt: string): AssessmentSession {
  // Zbierz wszystkie pytania ze wszystkich modułów
  const responses: QuestionResponse[] = QUESTIONNAIRE.modules.flatMap((module) =>
    module.questions.map((q) => ({
      questionId: q.id,
      state: 'pending' as const,
      value: undefined,
    })),
  )

  return {
    sessionId,
    questionnaireVersion: QUESTIONNAIRE.questionnaireVersion,
    rulesVersion: QUESTIONNAIRE.rulesVersion,
    schemaVersion: QUESTIONNAIRE.schemaVersion,
    startedAt,
    lastActiveAt: startedAt,
    currentQuestionIndex: 0,
    responses,
    skippedModules: [],
    contextAnswers: {},
    persistToStorage: false,
  }
}

// ─── Action types ──────────────────────────────────────────────────────────────

export type SessionAction =
  | { type: 'SET_RESPONSE'; questionId: string; value: ResponseValue; timestamp: string }
  | { type: 'SET_CONTEXT'; contextAnswers: ContextAnswers; timestamp: string }
  | { type: 'SKIP_QUESTION'; questionId: string; timestamp: string }
  | { type: 'SKIP_MODULE'; moduleId: ModuleId; timestamp: string }
  | { type: 'RESUME_MODULE'; moduleId: ModuleId }
  | { type: 'GO_TO_QUESTION'; index: number; timestamp: string }
  | { type: 'NEXT_QUESTION'; timestamp: string }
  | { type: 'PREV_QUESTION' }
  | { type: 'SET_PERSIST'; value: boolean }
  | { type: 'CLEAR_SESSION' }
  | { type: 'RESTORE_SESSION'; session: AssessmentSession }
  | { type: 'INVALIDATE_BRANCH'; questionId: string; timestamp: string }

// ─── Reducer ──────────────────────────────────────────────────────────────────

export function sessionReducer(
  state: AssessmentSession,
  action: SessionAction,
): AssessmentSession {
  switch (action.type) {
    case 'SET_RESPONSE': {
      const { questionId, value, timestamp } = action

      // Sprawdź, czy ta odpowiedź steruje gałęzią
      // Jeśli tak, oznacz odpowiedzi podrzędne jako not_shown
      const updatedResponses = state.responses.map((r) => {
        if (r.questionId === questionId) {
          return {
            ...r,
            value,
            state: 'answered' as const,
            answeredAt: timestamp,
          }
        }
        return r
      })

      let contextAnswers = state.contextAnswers
      if (questionId === 'M3CTX' && value !== 'yes' && contextAnswers.difficultExperiencePeriod) {
        const activeContext = { ...contextAnswers }
        delete activeContext.difficultExperiencePeriod
        contextAnswers = activeContext
      }

      return {
        ...state,
        responses: updatedResponses,
        contextAnswers,
        skippedModules: state.skippedModules.filter(
          (moduleId) => !QUESTIONNAIRE.modules.some(
            (module) => module.id === moduleId && module.questions.some((question) => question.id === questionId),
          ),
        ),
        lastActiveAt: timestamp,
      }
    }

    case 'SET_CONTEXT': {
      return {
        ...state,
        contextAnswers: action.contextAnswers,
        lastActiveAt: action.timestamp,
      }
    }

    case 'SKIP_QUESTION': {
      const { questionId, timestamp } = action
      return {
        ...state,
        responses: state.responses.map((r) =>
          r.questionId === questionId
            ? { ...r, value: undefined, state: 'skipped' as const, answeredAt: timestamp }
            : r,
        ),
        lastActiveAt: timestamp,
      }
    }

    case 'SKIP_MODULE': {
      const { moduleId, timestamp } = action

      // Pobierz pytania z modułu
      const moduleQuestions = QUESTIONNAIRE.modules
        .find((m) => m.id === moduleId)
        ?.questions.map((q) => q.id) ?? []

      const updatedResponses = state.responses.map((r) =>
        moduleQuestions.includes(r.questionId)
          ? { ...r, state: 'not_shown' as const, value: undefined, answeredAt: timestamp }
          : r,
      )

      return {
        ...state,
        responses: updatedResponses,
        skippedModules: state.skippedModules.includes(moduleId)
          ? state.skippedModules
          : [...state.skippedModules, moduleId],
        lastActiveAt: timestamp,
      }
    }

    case 'RESUME_MODULE': {
      const { moduleId } = action
      const moduleQuestions = QUESTIONNAIRE.modules
        .find((m) => m.id === moduleId)
        ?.questions.map((q) => q.id) ?? []

      const updatedResponses = state.responses.map((r) =>
        moduleQuestions.includes(r.questionId) && r.state === 'not_shown'
          ? { ...r, state: 'pending' as const, value: undefined, answeredAt: undefined }
          : r,
      )

      return {
        ...state,
        responses: updatedResponses,
        skippedModules: state.skippedModules.filter((m) => m !== moduleId),
      }
    }

    case 'GO_TO_QUESTION': {
      return {
        ...state,
        currentQuestionIndex: action.index,
        lastActiveAt: action.timestamp,
      }
    }

    case 'NEXT_QUESTION': {
      const totalQuestions = state.responses.length
      const next = Math.min(state.currentQuestionIndex + 1, totalQuestions - 1)
      return {
        ...state,
        currentQuestionIndex: next,
        lastActiveAt: action.timestamp,
      }
    }

    case 'PREV_QUESTION': {
      const prev = Math.max(state.currentQuestionIndex - 1, 0)
      return {
        ...state,
        currentQuestionIndex: prev,
      }
    }

    case 'SET_PERSIST': {
      return {
        ...state,
        persistToStorage: action.value,
      }
    }

    case 'CLEAR_SESSION': {
      return createEmptySession(state.sessionId, state.startedAt)
    }

    case 'RESTORE_SESSION': {
      return action.session
    }

    case 'INVALIDATE_BRANCH': {
      // Gdy zmienia się odpowiedź sterująca gałęzią — wyczyść odpowiedzi zależne
      // Implementacja: znajdź pytania z visibilityCondition.questionId === questionId
      const { questionId, timestamp } = action
      const dependentIds = QUESTIONNAIRE.modules
        .flatMap((m) => m.questions)
        .filter((q) => q.visibilityCondition?.questionId === questionId)
        .map((q) => q.id)

      if (dependentIds.length === 0) return state

      return {
        ...state,
        responses: state.responses.map((r) =>
          dependentIds.includes(r.questionId)
            ? { ...r, state: 'not_shown' as const, value: undefined, answeredAt: undefined }
            : r,
        ),
        lastActiveAt: timestamp,
      }
    }

    default: {
      return state
    }
  }
}
