import { ArrowRight, FileSpreadsheet, FileText, Mail, MessageSquare, NotebookPen, HardDrive } from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { toolIntegrations } from '@/features/marketing/content'

const icons: Record<string, LucideIcon> = {
  gmail: Mail,
  'google-docs': FileText,
  'google-sheets': FileSpreadsheet,
  notion: NotebookPen,
  drive: HardDrive,
  'slack-teams': MessageSquare,
}

export function IntegrationsSection() {
  return (
    <section id="integrations" className="border-b border-[#e6e8ec] bg-white scroll-mt-24">
      <div className="marketing-container py-20">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-[0.14em] text-[var(--marketing-accent)]">
            Connected tools
          </p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[var(--marketing-ink)] md:text-4xl lg:text-5xl">
            Work with Notion, Gmail, Docs, and Sheets—without leaving EMP
          </h2>
          <p className="mt-4 text-base leading-7 text-[#5c6777] md:text-lg md:leading-8">
            EMP stays the system of record for people, customers, and approvals.
            Your team keeps writing in Docs, modeling in Sheets, and chatting in
            Slack or Teams—EMP wires the workflows through.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {toolIntegrations.map((tool) => {
            const Icon = icons[tool.id] ?? FileText
            return (
              <article
                key={tool.id}
                className="flex flex-col rounded-2xl border border-[#e6e8ec] bg-[#f7f8fa] p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div
                    className="flex h-11 w-11 items-center justify-center rounded-xl text-white"
                    style={{ background: tool.accent }}
                  >
                    <Icon className="h-5 w-5" strokeWidth={1.75} />
                  </div>
                  <span className="rounded-full bg-white px-2.5 py-1 text-[0.65rem] font-semibold uppercase tracking-wide text-[#7a8494]">
                    {tool.category}
                  </span>
                </div>
                <h3 className="mt-4 text-xl font-bold text-[var(--marketing-ink)]">
                  {tool.name}
                </h3>
                <p className="mt-2 text-sm leading-6 text-[#5c6777]">
                  {tool.summary}
                </p>
                <ul className="mt-4 flex-1 space-y-2">
                  {tool.how.map((item) => (
                    <li
                      key={item}
                      className="flex gap-2 text-sm leading-6 text-[var(--marketing-ink)]"
                    >
                      <span
                        className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ background: tool.accent }}
                        aria-hidden
                      />
                      {item}
                    </li>
                  ))}
                </ul>
              </article>
            )
          })}
        </div>

        <div className="mt-10 flex flex-wrap items-center gap-4">
          <Link
            to="/contact"
            className="inline-flex h-12 items-center gap-2 rounded-full bg-[var(--marketing-navy)] px-6 text-sm font-bold text-white hover:opacity-90"
          >
            Talk integrations
            <ArrowRight className="h-4 w-4" strokeWidth={1.75} />
          </Link>
          <Link
            to="/why-emp"
            className="inline-flex h-12 items-center rounded-full border border-[var(--marketing-navy)] px-6 text-sm font-bold text-[var(--marketing-navy)] hover:bg-[#f7f8fa]"
          >
            See the shared core
          </Link>
        </div>
      </div>
    </section>
  )
}
