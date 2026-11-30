/**
 * Opcje standardowe dla pytań częstotliwości 0–3
 * oraz opcje specjalne: nie wiem / wolę pominąć
 */
export const FREQUENCY_OPTIONS = [
  { value: 0, label: 'Nigdy lub prawie nigdy' },
  { value: 1, label: 'Czasami' },
  { value: 2, label: 'Często' },
  { value: 3, label: 'Bardzo często' },
  { value: 'dontknow', label: 'Nie wiem', isDontKnow: true },
  { value: 'skip', label: 'Wolę pominąć', isSkip: true },
] as const

export const YESNO_OPTIONS = [
  { value: 'yes', label: 'Tak' },
  { value: 'no', label: 'Nie' },
  { value: 'dontknow', label: 'Nie pamiętam / nie wiem', isDontKnow: true },
  { value: 'skip', label: 'Wolę pominąć', isSkip: true },
] as const

export const YESNO_SIMPLE_OPTIONS = [
  { value: 'yes', label: 'Tak' },
  { value: 'no', label: 'Nie' },
  { value: 'dontknow', label: 'Nie wiem', isDontKnow: true },
  { value: 'skip', label: 'Wolę pominąć', isSkip: true },
] as const
