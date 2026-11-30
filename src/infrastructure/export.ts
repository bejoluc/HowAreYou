/**
 * Eksport raportu przez okno drukowania przeglądarki.
 * Nie generuje PDF po stronie serwera.
 * Polskie znaki są obsługiwane przez systemowe fonty.
 */
export function triggerPrint(): void {
  window.print()
}
