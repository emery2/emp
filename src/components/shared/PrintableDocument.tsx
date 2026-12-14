import type { ReactNode } from 'react'
import type { BrandingSettings, OrgSettings } from '@/types'
import { cn } from '@/lib/cn'

export function PrintableDocument({
  branding,
  org,
  title,
  subtitle,
  meta,
  children,
  className,
}: {
  branding: BrandingSettings
  org: OrgSettings
  title: string
  subtitle?: string
  meta?: ReactNode
  children: ReactNode
  className?: string
}) {
  const accent = branding.primaryColor || '#0070f2'
  const footer =
    branding.footerText?.trim() ||
    `${org.legalName} · ${org.address}`

  return (
    <article
      className={cn(
        'print-document mx-auto w-full max-w-[48rem] bg-white text-[#32363a]',
        className,
      )}
      style={{ ['--print-accent' as string]: accent }}
    >
      <header className="border-b-4 pb-4" style={{ borderColor: accent }}>
        <div className="flex items-start justify-between gap-4">
          <div className="flex min-w-0 items-start gap-3">
            {branding.logoUrl ? (
              <img
                src={branding.logoUrl}
                alt=""
                className="h-12 max-w-[8rem] object-contain"
              />
            ) : (
              <div
                className="flex h-12 w-12 items-center justify-center text-sm font-bold text-white"
                style={{ background: accent }}
              >
                {org.name.slice(0, 2).toUpperCase()}
              </div>
            )}
            <div className="min-w-0">
              <p className="text-base font-bold leading-tight">{org.legalName}</p>
              <p className="mt-0.5 text-xs text-[#6a6d70]">{org.address}</p>
              {branding.headerText?.trim() ? (
                <p className="mt-1 text-xs font-medium" style={{ color: accent }}>
                  {branding.headerText.trim()}
                </p>
              ) : null}
            </div>
          </div>
          {meta}
        </div>
        <h1 className="mt-6 text-2xl font-bold tracking-tight">{title}</h1>
        {subtitle ? (
          <p className="mt-1 text-sm text-[#6a6d70]">{subtitle}</p>
        ) : null}
      </header>

      <div className="py-6">{children}</div>

      <footer className="border-t border-[#d9d9d9] pt-3 text-[11px] text-[#89919a]">
        {footer}
      </footer>
    </article>
  )
}
