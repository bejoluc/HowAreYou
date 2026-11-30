import type { QuestionDefinition, QuestionResponse, ResponseValue } from '@/domain/models'

interface QuestionCardProps {
  question: QuestionDefinition & { moduleTitle?: string; moduleTimeframe?: string }
  currentResponse: QuestionResponse | undefined
  onAnswer: (questionId: string, value: ResponseValue) => void
  questionNumber: number
}

export function QuestionCard({ question, currentResponse, onAnswer, questionNumber }: QuestionCardProps) {
  const currentValue = currentResponse?.value

  const isMultiselect = question.kind === 'multiselect'
  const currentMulti = Array.isArray(currentValue) ? currentValue : []

  const handleMultiToggle = (optValue: string) => {
    // „Nie wiem" i „Wolę pominąć" są wyłączne
    const isExclusive = optValue === 'skip' || optValue === 'dontknow'
    const isCurrentlySelected = currentMulti.includes(optValue)

    let next: string[]
    if (isExclusive) {
      next = isCurrentlySelected ? [] : [optValue]
    } else {
      const withoutExclusive = currentMulti.filter((v) => v !== 'skip' && v !== 'dontknow')
      next = isCurrentlySelected
        ? withoutExclusive.filter((v) => v !== optValue)
        : [...withoutExclusive, optValue]
    }
    onAnswer(question.id, next)
  }

  return (
    <div className="bg-white border border-gray-200 rounded-xl p-6 shadow-sm">
      {/* Okres */}
      {question.timeframe && (
        <p className="text-xs text-teal-600 font-semibold uppercase tracking-wide mb-3">
          {question.timeframe}
        </p>
      )}

      {/* Treść pytania */}
      <fieldset>
        <legend className="text-base sm:text-lg font-medium text-gray-900 leading-snug mb-1">
          <span className="mr-2 font-semibold text-teal-700">{questionNumber}.</span>
          {question.text}
        </legend>

        {question.helpText && (
          <p className="text-sm text-gray-500 mb-4 mt-1">{question.helpText}</p>
        )}

        {!question.helpText && <div className="mb-4" />}

        {/* Opcje */}
        <div className="space-y-2" role={isMultiselect ? 'group' : undefined}>
          {question.options.map((opt) => {
            const optVal = String(opt.value)
            const isSelected = isMultiselect
              ? currentMulti.includes(optVal)
              : currentValue !== undefined && String(currentValue) === optVal

            const isSpecial = (opt as { isSkip?: boolean }).isSkip || (opt as { isDontKnow?: boolean }).isDontKnow || (opt as { isNA?: boolean }).isNA

            return (
              <label
                key={optVal}
                className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors min-h-[44px]
                  ${isSelected
                    ? 'border-teal-600 bg-teal-50 font-medium text-teal-900'
                    : 'border-gray-200 hover:border-teal-400 hover:bg-gray-50 text-gray-700'
                  }
                  ${isSpecial ? 'border-dashed opacity-80' : ''}
                `}
              >
                {isMultiselect ? (
                  <input
                    type="checkbox"
                    name={question.id}
                    value={optVal}
                    checked={isSelected}
                    onChange={() => handleMultiToggle(optVal)}
                    className="w-5 h-5 accent-teal-700 cursor-pointer flex-shrink-0"
                    aria-describedby={`${question.id}-${optVal}-label`}
                  />
                ) : (
                  <input
                    type="radio"
                    name={question.id}
                    value={optVal}
                    checked={isSelected}
                    onChange={() => onAnswer(question.id, opt.value as ResponseValue)}
                    className="w-5 h-5 accent-teal-700 cursor-pointer flex-shrink-0"
                    aria-describedby={`${question.id}-${optVal}-label`}
                  />
                )}
                <span id={`${question.id}-${optVal}-label`} className="text-sm leading-snug">
                  {opt.label}
                </span>
              </label>
            )
          })}
        </div>

        {/* Oznaczenie kontekstowe */}
        {!question.isScored && (
          <p className="text-xs text-gray-400 mt-3">
            To pytanie kontekstowe — odpowiedź nie wchodzi do żadnej sumy.
          </p>
        )}
      </fieldset>
    </div>
  )
}
