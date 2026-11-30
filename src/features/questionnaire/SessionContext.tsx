import React, {
  createContext,
  useContext,
  useReducer,
  useCallback,
  useEffect,
  type ReactNode,
} from 'react'
import type { AssessmentSession, ResponseValue } from '@/domain/models'
import { sessionReducer, createEmptySession, type SessionAction } from '@/domain/sessionReducer'
import { persistDraft, loadDraft, clearDraft } from '@/infrastructure/sessionStorage'
import { generateId, nowISO } from '@/domain/utils'

interface SessionContextValue {
  session: AssessmentSession
  dispatch: (action: SessionAction) => void
  storageWarning: string | null
  clearAndReset: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

export function SessionProvider({ children }: { children: ReactNode }) {
  const [storageWarning, setStorageWarning] = React.useState<string | null>(null)

  const [session, dispatch] = useReducer(
    sessionReducer,
    undefined,
    () => createEmptySession(generateId(), nowISO()),
  )

  // Sprawdź przy starcie czy jest draft do wznowienia (opt-in)
  // NIE wznawia automatycznie — użytkownik musi potwierdzić
  // (obsługiwane w OnboardingPage)

  const clearAndReset = useCallback(() => {
    clearDraft()
    dispatch({ type: 'CLEAR_SESSION' })
    setStorageWarning(null)
  }, [])

  // Auto-persist gdy user się zdecydował
  useEffect(() => {
    if (session.persistToStorage) {
      if (!persistDraft(session)) {
        setStorageWarning(
          'Nie udało się zapisać postępu w pamięci przeglądarki. Odpowiedzi są przechowywane tylko w bieżącej karcie.',
        )
      } else {
        setStorageWarning(null)
      }
    }
  }, [session])

  // TTL jest sprawdzany także podczas długiej, aktywnej sesji.
  useEffect(() => {
    if (!session.persistToStorage) return

    const timer = window.setInterval(() => {
      const result = loadDraft()
      if (!result.ok && result.reason === 'expired') {
        dispatch({ type: 'CLEAR_SESSION' })
        setStorageWarning('Zapisany postęp wygasł po 24 godzinach i został usunięty. Możesz kontynuować w tej karcie.')
      } else if (!result.ok && result.reason === 'storage_error') {
        setStorageWarning('Nie można odczytać pamięci przeglądarki. Bieżące odpowiedzi pozostają w pamięci tej karty.')
      }
    }, 60_000)

    return () => window.clearInterval(timer)
  }, [session.persistToStorage, dispatch])

  return (
    <SessionContext.Provider value={{ session, dispatch, storageWarning, clearAndReset }}>
      {children}
    </SessionContext.Provider>
  )
}

export function useSession(): SessionContextValue {
  const ctx = useContext(SessionContext)
  if (!ctx) throw new Error('useSession must be used inside SessionProvider')
  return ctx
}

export function useSetResponse() {
  const { dispatch } = useSession()
  return useCallback(
    (questionId: string, value: ResponseValue) => {
      dispatch({ type: 'SET_RESPONSE', questionId, value, timestamp: nowISO() })
    },
    [dispatch],
  )
}

export { loadDraft }
