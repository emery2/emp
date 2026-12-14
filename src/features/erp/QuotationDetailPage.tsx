import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Mail, Printer } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  commercialKeys,
  decideQuotation,
  fetchQuotation,
  sendQuotationByEmail,
} from '@/api/commercial'
import { fetchIntegrations, integrationKeys } from '@/api/integrations'
import { fetchOrgSettings, settingsKeys } from '@/api/settings'
import { ApprovalTimeline } from '@/components/shared/workflow/ApprovalTimeline'
import { WorkflowActions } from '@/components/shared/workflow/WorkflowActions'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { QuotationPrintDocument } from '@/features/erp/QuotationPrintDocument'
import {
  canFinanceApproveQuotation,
  canMarkQuotationSent,
} from '@/features/erp/quotation-rules'
import { useAuth } from '@/hooks/useAuth'
import { useBranding } from '@/hooks/useBranding'
import { formatCurrency, formatDate } from '@/lib/formatters'
import type { WorkflowActionOption } from '@/types/workflow'

export function QuotationDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const brandingQuery = useBranding()
  const orgQuery = useQuery({
    queryKey: settingsKeys.org,
    queryFn: fetchOrgSettings,
  })
  const integrationsQuery = useQuery({
    queryKey: integrationKeys.snapshot,
    queryFn: fetchIntegrations,
  })

  const query = useQuery({
    queryKey: commercialKeys.quotation(id),
    queryFn: () => fetchQuotation(id),
    enabled: Boolean(id),
  })

  const [recipient, setRecipient] = useState('')
  const [emailNote, setEmailNote] = useState('')

  useEffect(() => {
    if (query.data?.recipientEmail) {
      setRecipient(query.data.recipientEmail)
    }
  }, [query.data?.recipientEmail])

  const mutation = useMutation({
    mutationFn: ({
      action,
      comment,
    }: {
      action: 'approve' | 'reject' | 'return' | 'send'
      comment?: string
    }) => {
      if (!user) throw new Error('Not signed in')
      return decideQuotation(user, id, action, comment)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: commercialKeys.quotations })
      void queryClient.invalidateQueries({
        queryKey: commercialKeys.quotation(id),
      })
      void queryClient.invalidateQueries({ queryKey: commercialKeys.opportunities })
      toast.success('Quotation updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const emailMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return sendQuotationByEmail(user, id, {
        to: recipient,
        note: emailNote || undefined,
      })
    },
    onSuccess: (data) => {
      queryClient.setQueryData(commercialKeys.quotation(id), data)
      void queryClient.invalidateQueries({ queryKey: commercialKeys.quotations })
      toast.success(`Branded PDF emailed to ${data.recipientEmail}`)
      setEmailNote('')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (query.isLoading || brandingQuery.isLoading || orgQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (query.isError || !query.data) {
    return (
      <QueryError
        message={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => void query.refetch()}
      />
    )
  }

  if (!brandingQuery.data || !orgQuery.data) {
    return (
      <QueryError
        message="Could not load organization branding for the printable document."
        onRetry={() => {
          void brandingQuery.refetch()
          void orgQuery.refetch()
        }}
      />
    )
  }

  const quotation = query.data
  const branding = brandingQuery.data
  const org = orgQuery.data
  const gmail = integrationsQuery.data?.connectors.find((c) => c.id === 'gmail')
  const gmailConnected = gmail?.status === 'connected'
  const canEmail =
    Boolean(user) &&
    (canMarkQuotationSent(user!, quotation) || quotation.status === 'sent')

  const actions: WorkflowActionOption[] = []
  if (user && canFinanceApproveQuotation(user, quotation)) {
    actions.push(
      { action: 'approve', label: 'Approve (Finance)' },
      { action: 'reject', label: 'Reject', variant: 'destructive' },
      { action: 'return', label: 'Return to draft', variant: 'ghost' },
    )
  }
  if (user && canMarkQuotationSent(user, quotation)) {
    actions.push({ action: 'send', label: 'Mark sent (no email)' })
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="no-print space-y-6">
        <PageHeader
          title={quotation.number}
          description={`${quotation.accountName} · ${formatCurrency(quotation.total, quotation.currency)}`}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge variant="warning" dot>
                {quotation.status.replaceAll('_', ' ')}
              </StatusBadge>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="gap-1.5"
                onClick={() => window.print()}
              >
                <Printer className="h-4 w-4" strokeWidth={1.5} />
                Print / PDF
              </Button>
            </div>
          }
        />

        {quotation.opportunityId ? (
          <p className="text-sm text-text-secondary">
            Source opportunity:{' '}
            <Link
              className="text-primary hover:underline"
              to={`/crm/opportunities/${quotation.opportunityId}`}
            >
              {quotation.opportunityId}
            </Link>
          </p>
        ) : null}

        <section className="bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold">Lines</h2>
          <ul className="space-y-2">
            {quotation.lines.map((line) => (
              <li
                key={line.id}
                className="flex items-center justify-between bg-surface-hover px-3 py-2 text-sm"
              >
                <span>
                  {line.sku} · {line.description} × {line.quantity}
                </span>
                <span className="tabular-nums">
                  {formatCurrency(
                    line.unitPrice * line.quantity,
                    quotation.currency,
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="bg-surface p-4">
          <h2 className="mb-3 text-sm font-semibold">Approval history</h2>
          <ApprovalTimeline decisions={quotation.decisions} />
        </section>

        <WorkflowActions
          actions={actions}
          disabled={mutation.isPending}
          onAction={(action, comment) =>
            mutation.mutate({
              action: action as 'approve' | 'reject' | 'return' | 'send',
              comment,
            })
          }
        />

        {canEmail ? (
          <section className="space-y-3 border border-divider bg-surface p-4">
            <div>
              <h2 className="text-sm font-semibold">Email branded document</h2>
              <p className="mt-1 text-xs text-text-muted">
                Sends the same letterhead PDF via Gmail (Settings → Integrations).
                Demo: no real SMTP—delivery is logged on this quotation.
              </p>
            </div>
            {!gmailConnected ? (
              <p className="rounded-sm border border-warning/40 bg-warning-subtle px-3 py-2 text-sm text-warning">
                Gmail is disconnected.{' '}
                <Link
                  to="/settings/integrations"
                  className="font-semibold underline"
                >
                  Connect Gmail
                </Link>{' '}
                before sending.
              </p>
            ) : (
              <p className="text-xs text-text-secondary">
                From:{' '}
                <span className="font-medium text-text-primary">
                  {gmail?.accountLabel}
                </span>
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="quote-email-to">Recipient</Label>
                <Input
                  id="quote-email-to"
                  type="email"
                  value={recipient}
                  onChange={(event) => setRecipient(event.target.value)}
                  placeholder="customer@example.com"
                />
              </div>
              <div className="space-y-1.5 sm:col-span-2">
                <Label htmlFor="quote-email-note">Note (optional)</Label>
                <Input
                  id="quote-email-note"
                  value={emailNote}
                  onChange={(event) => setEmailNote(event.target.value)}
                  placeholder="Included in the audit trail"
                />
              </div>
            </div>
            <Button
              type="button"
              className="gap-1.5"
              disabled={
                emailMutation.isPending || !gmailConnected || !recipient.trim()
              }
              onClick={() => emailMutation.mutate()}
            >
              <Mail className="h-4 w-4" strokeWidth={1.5} />
              {emailMutation.isPending
                ? 'Sending…'
                : 'Send branded PDF by email'}
            </Button>

            {(quotation.emailDeliveries?.length ?? 0) > 0 ? (
              <div className="border-t border-divider pt-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-text-muted">
                  Email log
                </h3>
                <ul className="mt-2 space-y-2">
                  {quotation.emailDeliveries?.map((delivery) => (
                    <li
                      key={delivery.id}
                      className="bg-surface-hover px-3 py-2 text-sm"
                    >
                      <p className="font-medium text-text-primary">
                        {delivery.to}
                      </p>
                      <p className="text-xs text-text-secondary">
                        {delivery.subject}
                      </p>
                      <p className="mt-1 text-xs text-text-muted">
                        {delivery.attachmentName} · from {delivery.from} ·{' '}
                        {formatDate(delivery.sentAt)} · {delivery.sentByName}
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </section>
        ) : null}
      </div>

      <section className="no-print space-y-3 border border-divider bg-surface p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Customer document</h2>
            <p className="text-xs text-text-muted">
              Letterhead from Branding. Print locally or email after Finance
              approval.
            </p>
          </div>
          <Button
            type="button"
            size="sm"
            className="gap-1.5"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" strokeWidth={1.5} />
            Print branded quotation
          </Button>
        </div>
        <div className="overflow-auto border border-divider bg-[#f5f6f7] p-4">
          <QuotationPrintDocument
            quotation={quotation}
            branding={branding}
            org={org}
          />
        </div>
      </section>

      <div id="emp-print-root" className="hidden print:block">
        <QuotationPrintDocument
          quotation={quotation}
          branding={branding}
          org={org}
        />
      </div>
    </div>
  )
}
