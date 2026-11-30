/**
 * Generuje prosty, unikalny identyfikator sesji.
 * ID przekazywane jako zależność do silnika — nie losowane w funkcji interpretującej.
 */
export function generateId(): string {
  const arr = new Uint8Array(16)
  crypto.getRandomValues(arr)
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('')
}

/**
 * Zwraca aktualny czas w formacie ISO 8601.
 * Przekazywane jako zależność do silnika — nie używać Date.now() w logice reguł.
 */
export function nowISO(): string {
  return new Date().toISOString()
}

/**
 * Formatuje datę w polskim locale.
 */
export function formatDatePL(isoString: string): string {
  try {
    return new Date(isoString).toLocaleDateString('pl-PL', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    })
  } catch {
    return isoString
  }
}
