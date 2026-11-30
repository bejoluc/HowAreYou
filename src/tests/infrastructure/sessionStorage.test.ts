import { describe, it, expect, beforeEach } from 'vitest'
import { persistDraft, loadDraft, clearDraft, isDraftValid } from '@/infrastructure/sessionStorage'
import { createEmptySession } from '@/domain/sessionReducer'
import { QUESTIONNAIRE } from '@/content/questionnaire'

// Mockuje sessionStorage
function mockSessionStorage() {
  const store: Record<string, string> = {}
  return {
    getItem: (key: string) => store[key] ?? null,
    setItem: (key: string, val: string) => { store[key] = val },
    removeItem: (key: string) => { delete store[key] },
    clear: () => Object.keys(store).forEach((k) => delete store[k]),
  }
}

describe('sessionStorage infrastructure', () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: mockSessionStorage(),
      writable: true,
    })
  })

  it('loadDraft zwraca not_found gdy nic nie zapisano', () => {
    const result = loadDraft()
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('not_found')
  })

  it('persistDraft + loadDraft round-trip', () => {
    const session = createEmptySession('s1', '2026-01-01T00:00:00Z')
    const withPersist = { ...session, persistToStorage: true }
    expect(persistDraft(withPersist)).toBe(true)
    const loaded = loadDraft()
    expect(loaded.ok).toBe(true)
    if (loaded.ok) {
      expect(loaded.session.sessionId).toBe('s1')
    }
    expect(isDraftValid()).toBe(true)
  })

  it('clearDraft usuwa dane', () => {
    const session = createEmptySession('s2', '2026-01-01T00:00:00Z')
    persistDraft({ ...session, persistToStorage: true })
    clearDraft()
    const result = loadDraft()
    expect(result.ok).toBe(false)
    expect(isDraftValid()).toBe(false)
  })

  it('NIE zapisuje gdy persistToStorage = false', () => {
    const session = createEmptySession('s3', '2026-01-01T00:00:00Z')
    // persistToStorage domyślnie false
    persistDraft(session)
    const result = loadDraft()
    expect(result.ok).toBe(false)
  })

  it('zwraca invalid dla uszkodzonego JSON', () => {
    sessionStorage.setItem('mapa-trudnosci-draft', 'not-json{{{')
    const result = loadDraft()
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toBe('invalid')
  })

  it('usuwa szkic po przekroczeniu TTL', () => {
    const session = createEmptySession('expired', '2026-01-01T00:00:00Z')
    sessionStorage.setItem('mapa-trudnosci-draft', JSON.stringify({
      savedAt: 0,
      questionnaireVersion: QUESTIONNAIRE.questionnaireVersion,
      session,
    }))
    const result = loadDraft()
    expect(result).toEqual({ ok: false, reason: 'expired' })
    expect(sessionStorage.getItem('mapa-trudnosci-draft')).toBeNull()
  })

  it('nie wznawia szkicu z niezgodną wersją sesji', () => {
    const session = { ...createEmptySession('old', '2026-01-01T00:00:00Z'), rulesVersion: 'old-rules' }
    sessionStorage.setItem('mapa-trudnosci-draft', JSON.stringify({
      savedAt: Date.now(),
      questionnaireVersion: QUESTIONNAIRE.questionnaireVersion,
      session,
    }))
    const result = loadDraft()
    expect(result).toEqual({ ok: false, reason: 'version_mismatch' })
  })

  it('zwraca false przy błędzie zapisu i nie wywraca sesji', () => {
    Object.defineProperty(globalThis, 'sessionStorage', {
      value: { ...mockSessionStorage(), setItem: () => { throw new Error('quota') } },
      writable: true,
    })
    const session = { ...createEmptySession('quota', '2026-01-01T00:00:00Z'), persistToStorage: true }
    expect(persistDraft(session)).toBe(false)
  })
})
