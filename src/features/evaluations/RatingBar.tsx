import { cn } from '@/lib/cn'

export function RatingBar({
  id,
  min = 1,
  max = 5,
  value,
  labels,
  disabled,
  onChange,
}: {
  id: string
  min?: number
  max?: number
  value?: number
  labels?: string[]
  disabled?: boolean
  onChange?: (value: number) => void
}) {
  const steps = Array.from({ length: max - min + 1 }, (_, i) => min + i)
  const selectedLabel =
    value !== undefined && labels?.length
      ? labels[value - min] ?? labels[Math.min(labels.length - 1, value - min)]
      : undefined

  return (
    <div className="space-y-2">
      <div
        id={id}
        role="radiogroup"
        aria-label="Rating"
        className="flex w-full gap-1"
      >
        {steps.map((n) => {
          const active = value !== undefined && n <= value
          const selected = value === n
          return (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={selected}
              disabled={disabled}
              title={labels?.[n - min]}
              onClick={() => onChange?.(n)}
              className={cn(
                'h-9 flex-1 transition-colors',
                active ? 'bg-primary' : 'bg-surface-hover',
                selected ? 'ring-2 ring-primary ring-offset-1 ring-offset-surface' : '',
                disabled
                  ? 'cursor-default opacity-80'
                  : 'cursor-pointer hover:brightness-95',
              )}
            >
              <span className="sr-only">{n}</span>
            </button>
          )
        })}
      </div>
      <div className="flex justify-between text-[11px] text-text-muted">
        <span>{min}</span>
        <span className="text-text-secondary">
          {value !== undefined
            ? selectedLabel
              ? `${value} · ${selectedLabel}`
              : String(value)
            : 'Tap a bar'}
        </span>
        <span>{max}</span>
      </div>
    </div>
  )
}
