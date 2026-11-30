import { z } from 'zod'
import { AssessmentSessionSchema, type AssessmentSession } from '@/domain/models'
import { QUESTIONNAIRE } from '@/content/questionnaire'

const SESSION_KEY = 'mapa-trudnosci-draft'
const TTL_MS = 24 * 60 * 60 * 1000 // 24 godziny

export type StorageResult =
  | { ok: true; session: AssessmentSession }
  | { ok: false; reason: 'not_found' | 'expired' | 'invalid' | 'version_mismatch' | 'storage_error' }

/** Schemat wrapper z TTL */
const DraftWrapperSchema = z.object({
  savedAt: z.number(),
  questionnaireVersion: z.string(),
  session: AssessmentSessionSchema,
})

/**
 * Zapisuje sesję do sessionStorage jeśli użytkownik wyraził na to zgodę.
 * Błędy storage (quota, tryb prywatny) nie wywracają aplikacji.
 */
export function persistDraft(session: AssessmentSession): boolean {
  if (!session.persistToStorage) return true

  try {
    const wrapper = {
      savedAt: Date.now(),
      questionnaireVersion: QUESTIONNAIRE.questionnaireVersion,
      session,
    }
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(wrapper))
    return true
  } catch {
    // quota exceeded lub brak dostępu — kontynuuj w RAM
    return false
  }
}

/**
 * Odczytuje i waliduje draft z sessionStorage.
 * Sprawdza TTL 24h i wersję kwestionariusza.
 * Uszkodzony JSON nie wywraca aplikacji.
 * UWAGA: sessionStorage jest dostępny dla wszystkich skryptów strony — nie jest bezpieczny.
 */
export function loadDraft(): StorageResult {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    if (!raw) return { ok: false, reason: 'not_found' }

    let parsed: unknown
    try {
      parsed = JSON.parse(raw)
    } catch {
      return { ok: false, reason: 'invalid' }
    }

    const result = DraftWrapperSchema.safeParse(parsed)
    if (!result.success) return { ok: false, reason: 'invalid' }

    const { savedAt, questionnaireVersion, session } = result.data

    // TTL check
    if (Date.now() - savedAt > TTL_MS) {
      clearDraft()
      return { ok: false, reason: 'expired' }
    }

    // Version check
    if (
      questionnaireVersion !== QUESTIONNAIRE.questionnaireVersion ||
      session.questionnaireVersion !== QUESTIONNAIRE.questionnaireVersion ||
      session.rulesVersion !== QUESTIONNAIRE.rulesVersion ||
      session.schemaVersion !== QUESTIONNAIRE.schemaVersion
    ) {
      return { ok: false, reason: 'version_mismatch' }
    }

    return { ok: true, session }
  } catch {
    return { ok: false, reason: 'storage_error' }
  }
}

/**
 * Usuwa draft z sessionStorage i RAM.
 * Nie usuwa PDF już pobranego przez użytkownika.
 */
export function clearDraft(): void {
  try {
    sessionStorage.removeItem(SESSION_KEY)
  } catch {
    // Ignoruj błędy
  }
}

/**
 * Sprawdza czy TTL wciąż jest ważny (do użycia podczas aktywnej sesji).
 */
export function isDraftValid(): boolean {
  return loadDraft().ok
}
