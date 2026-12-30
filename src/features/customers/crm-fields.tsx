import type { ReactNode } from 'react'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/cn'

export const selectClassName =
  'flex h-9 w-full rounded-md border-0 border-b-2 border-transparent bg-surface-hover px-3 text-sm text-text-primary focus-visible:border-primary focus-visible:outline-none'

export function Field({
  label,
  value,
}: {
  label: string
  value: ReactNode
}) {
  return (
    <div>
      <p className="text-xs text-text-muted">{label}</p>
      <div className="text-sm text-text-primary">{value || '—'}</div>
    </div>
  )
}

export function FormSelect({
  id,
  label,
  value,
  onChange,
  children,
  className,
}: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  children: ReactNode
  className?: string
}) {
  return (
    <div className={className}>
      <Label htmlFor={id}>{label}</Label>
      <select
        id={id}
        className={cn(selectClassName, 'mt-1')}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      >
        {children}
      </select>
    </div>
  )
}
