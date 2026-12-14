import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  FileSpreadsheet,
  FileText,
  HardDrive,
  Mail,
  MessageSquare,
  NotebookPen,
  type LucideIcon,
} from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import {
  connectIntegration,
  disconnectIntegration,
  fetchIntegrations,
  integrationKeys,
  updateEmailRouting,
} from '@/api/integrations'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/cn'
import type {
  EmailRoutingChannel,
  EmailRoutingRule,
  IntegrationConnector,
  IntegrationId,
  IntegrationStatus,
} from '@/types/integrations'

const icons: Record<IntegrationId, LucideIcon> = {
  gmail: Mail,
  'google-docs': FileText,
  'google-sheets': FileSpreadsheet,
  'google-drive': HardDrive,
  notion: NotebookPen,
  'slack-teams': MessageSquare,
}

function statusVariant(
  status: IntegrationStatus,
): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'connected') return 'success'
  if (status === 'error') return 'danger'
  return 'neutral'
}

function statusLabel(status: IntegrationStatus): string {
  if (status === 'connected') return 'Connected'
  if (status === 'error') return 'Error'
  return 'Disconnected'
}

function formatSync(iso: string | null): string {
  if (!iso) return 'Never'
  try {
    return new Date(iso).toLocaleString()
  } catch {
    return iso
  }
}

export function IntegrationsPage() {
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: integrationKeys.snapshot,
    queryFn: fetchIntegrations,
  })
  const [selectedId, setSelectedId] = useState<IntegrationId>('gmail')
  const [routingDraft, setRoutingDraft] = useState<EmailRoutingRule[] | null>(
    null,
  )

  useEffect(() => {
    if (query.data) setRoutingDraft(null)
  }, [query.data])

  const connectMutation = useMutation({
    mutationFn: (id: IntegrationId) => connectIntegration(id),
    onSuccess: (data, id) => {
      queryClient.setQueryData(integrationKeys.snapshot, data)
      toast.success(
        id === 'gmail'
          ? 'Gmail connected as emp-notifications@norf.example'
          : 'Integration connected',
      )
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const disconnectMutation = useMutation({
    mutationFn: (id: IntegrationId) => disconnectIntegration(id),
    onSuccess: (data) => {
      queryClient.setQueryData(integrationKeys.snapshot, data)
      toast.success('Integration disconnected')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const routingMutation = useMutation({
    mutationFn: updateEmailRouting,
    onSuccess: (data) => {
      queryClient.setQueryData(integrationKeys.snapshot, data)
      setRoutingDraft(null)
      toast.success('Email routing updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const connectors = query.data?.connectors ?? []
  const selected = useMemo(
    () => connectors.find((c) => c.id === selectedId) ?? connectors[0],
    [connectors, selectedId],
  )
  const routing = routingDraft ?? query.data?.emailRouting ?? []
  const gmail = connectors.find((c) => c.id === 'gmail')
  const gmailConnected = gmail?.status === 'connected'

  if (query.isLoading) {
    return <Skeleton className="h-96 w-full max-w-6xl" />
  }

  if (query.isError) {
    return (
      <QueryError
        message={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const updateRule = (
    id: EmailRoutingRule['id'],
    patch: Partial<Pick<EmailRoutingRule, 'enabled' | 'channel'>>,
  ) => {
    setRoutingDraft((current) => {
      const base = current ?? query.data?.emailRouting ?? []
      return base.map((rule) =>
        rule.id === id ? { ...rule, ...patch } : rule,
      )
    })
  }

  return (
    <div className="max-w-6xl space-y-6">
      <PageHeader
        title="Integrations"
        description="Connect the tools your org already uses. EMP stays the system of record; email and docs ride on top."
      />

      {gmailConnected ? (
        <p className="rounded-sm border border-success/30 bg-success-subtle px-3 py-2 text-sm text-success">
          Tenant email is connected as{' '}
          <span className="font-semibold">{gmail.accountLabel}</span>. Leave and
          Service Desk events can route through Gmail when enabled below.
        </p>
      ) : (
        <p className="rounded-sm border border-divider bg-surface px-3 py-2 text-sm text-text-secondary">
          Connect Gmail to send approval and SLA notifications from EMP. Demo
          only—no real OAuth or SMTP.
        </p>
      )}

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <ul className="space-y-3">
          {connectors.map((connector) => (
            <ConnectorCard
              key={connector.id}
              connector={connector}
              active={selected?.id === connector.id}
              busy={
                connectMutation.isPending || disconnectMutation.isPending
              }
              onSelect={() => setSelectedId(connector.id)}
              onConnect={() => connectMutation.mutate(connector.id)}
              onDisconnect={() => disconnectMutation.mutate(connector.id)}
            />
          ))}
        </ul>

        {selected ? (
          <Card className="border border-divider shadow-none">
            <CardHeader className="border-b border-divider">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <CardTitle className="text-lg">{selected.name}</CardTitle>
                  <p className="mt-1 text-sm text-text-secondary">
                    {selected.summary}
                  </p>
                </div>
                <StatusBadge
                  variant={statusVariant(selected.status)}
                  dot
                >
                  {statusLabel(selected.status)}
                </StatusBadge>
              </div>
            </CardHeader>
            <CardContent className="space-y-5 p-4 md:p-6">
              <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-text-muted">Account</dt>
                  <dd className="font-medium text-text-primary">
                    {selected.accountLabel ?? 'Not connected'}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Last sync</dt>
                  <dd className="font-medium text-text-primary">
                    {formatSync(selected.lastSyncAt)}
                  </dd>
                </div>
              </dl>

              <div>
                <p className="text-sm font-semibold text-text-primary">
                  Scopes
                </p>
                <ul className="mt-2 space-y-1.5">
                  {selected.scopes.map((scope) => (
                    <li
                      key={scope}
                      className="text-sm text-text-secondary before:mr-2 before:content-['•']"
                    >
                      {scope}
                    </li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="text-sm font-semibold text-text-primary">
                  How EMP uses it
                </p>
                <ul className="mt-2 space-y-1.5">
                  {selected.how.map((item) => (
                    <li
                      key={item}
                      className="text-sm text-text-secondary before:mr-2 before:content-['•']"
                    >
                      {item}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                {selected.status === 'connected' ? (
                  <Button
                    variant="ghost"
                    disabled={disconnectMutation.isPending}
                    onClick={() => disconnectMutation.mutate(selected.id)}
                  >
                    Disconnect
                  </Button>
                ) : (
                  <Button
                    disabled={connectMutation.isPending}
                    onClick={() => connectMutation.mutate(selected.id)}
                  >
                    {selected.id === 'gmail'
                      ? 'Connect with Google'
                      : `Connect ${selected.name}`}
                  </Button>
                )}
              </div>

              {selected.id === 'gmail' ? (
                <div className="space-y-3 border-t border-divider pt-5">
                  <div>
                    <h3 className="text-sm font-semibold text-text-primary">
                      Email routing
                    </h3>
                    <p className="mt-1 text-xs text-text-muted">
                      Choose which EMP events send mail via Gmail vs stay
                      in-app only. Requires Gmail connected to deliver
                      externally.
                    </p>
                  </div>
                  <ul className="space-y-3">
                    {routing.map((rule) => (
                      <li
                        key={rule.id}
                        className="space-y-2 bg-surface-hover px-3 py-3"
                      >
                        <div className="flex items-start gap-3">
                          <Checkbox
                            checked={rule.enabled}
                            onCheckedChange={(value) =>
                              updateRule(rule.id, {
                                enabled: Boolean(value),
                              })
                            }
                            aria-label={`Enable ${rule.label}`}
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-medium">
                              {rule.label}
                            </p>
                            <p className="text-xs text-text-muted">
                              {rule.description}
                            </p>
                          </div>
                        </div>
                        <div className="ml-7 flex flex-wrap items-center gap-3">
                          <Label
                            htmlFor={`${rule.id}-channel`}
                            className="text-xs text-text-muted"
                          >
                            Channel
                          </Label>
                          <select
                            id={`${rule.id}-channel`}
                            className="h-8 rounded-sm border border-divider bg-surface px-2 text-sm"
                            value={rule.channel}
                            disabled={!rule.enabled}
                            onChange={(event) =>
                              updateRule(rule.id, {
                                channel: event.target
                                  .value as EmailRoutingChannel,
                              })
                            }
                          >
                            <option value="gmail">Gmail</option>
                            <option value="in_app">In-app only</option>
                          </select>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <Button
                    disabled={
                      !routingDraft ||
                      routingMutation.isPending ||
                      (!gmailConnected &&
                        routing.some(
                          (r) => r.enabled && r.channel === 'gmail',
                        ))
                    }
                    onClick={() => routingMutation.mutate(routing)}
                  >
                    Save email routing
                  </Button>
                  {!gmailConnected ? (
                    <p className="text-xs text-warning">
                      Connect Gmail before saving rules that use the Gmail
                      channel.
                    </p>
                  ) : null}
                </div>
              ) : null}
            </CardContent>
          </Card>
        ) : null}
      </div>
    </div>
  )
}

function ConnectorCard({
  connector,
  active,
  busy,
  onSelect,
  onConnect,
  onDisconnect,
}: {
  connector: IntegrationConnector
  active: boolean
  busy: boolean
  onSelect: () => void
  onConnect: () => void
  onDisconnect: () => void
}) {
  const Icon = icons[connector.id]
  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className={cn(
          'w-full border border-divider bg-surface p-4 text-left transition-colors hover:bg-surface-hover',
          active && 'border-primary bg-sidebar-active',
        )}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center bg-surface-hover text-text-primary">
            <Icon className="h-4 w-4" strokeWidth={1.5} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-semibold text-text-primary">
                {connector.name}
              </p>
              <StatusBadge
                variant={statusVariant(connector.status)}
                dot
              >
                {statusLabel(connector.status)}
              </StatusBadge>
              <span className="text-[10px] font-semibold uppercase tracking-wide text-text-muted">
                {connector.category}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-text-secondary">
              {connector.summary}
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {connector.status === 'connected' ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={(event) => {
                      event.stopPropagation()
                      onSelect()
                    }}
                  >
                    Manage
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={busy}
                    onClick={(event) => {
                      event.stopPropagation()
                      onDisconnect()
                    }}
                  >
                    Disconnect
                  </Button>
                </>
              ) : (
                <Button
                  type="button"
                  size="sm"
                  disabled={busy}
                  onClick={(event) => {
                    event.stopPropagation()
                    onConnect()
                  }}
                >
                  {connector.id === 'gmail' ? 'Connect with Google' : 'Connect'}
                </Button>
              )}
            </div>
          </div>
        </div>
      </button>
    </li>
  )
}
