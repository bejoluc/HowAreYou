interface ProgressBarProps {
  label: string
  value: number
  max: number
}

export function ProgressBar({ label, value, max }: ProgressBarProps) {
  const percent = max > 0 ? Math.round((value / max) * 100) : 0

  return (
    <div>
      <div className="flex justify-between items-center mb-1">
        <span className="text-sm text-gray-700">{label}</span>
        <span className="text-sm text-gray-500">{percent}%</span>
      </div>
      <progress
        className="progress-track"
        value={max > 0 ? Math.min(Math.max(value, 0), max) : 0}
        max={max > 0 ? max : 1}
        aria-label={label}
      />
    </div>
  )
}
