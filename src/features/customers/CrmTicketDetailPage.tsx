import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { crmKeys, fetchTicket, updateTicketStatus } from '@/api/crm'
import { PermissionGate } from '@/access/guards'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  TICKET_PRIORITY_LABEL,
  TICKET_PRIORITY_VARIANT,
  TICKET_STATUS_LABEL,
  TICKET_STATUS_VARIANT,
  displayDateTime,
} from '@/features/customers/crm-copy'
import { Field } from '@/features/customers/crm-fields'
import { useTenant } from '@/hooks/useTenant'
import type { CrmTicketStatus } from '@/types'

export function CrmTicketDetailPage() {
  const { id = '' } = useParams()
  const { tenant } = useTenant()
  const queryClient = useQueryClient()
  const query = useQuery({
    queryKey: crmKeys.ticket(tenant.id, id),
    queryFn: () => fetchTicket(tenant.id, id),
    enabled: Boolean(id),
  })
  const mutation = useMutation({
    mutationFn: (status: CrmTicketStatus) =>
      updateTicketStatus(tenant.id, id, status),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success('Ticket updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32 w-full" />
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

  const ticket = query.data
  return (
    <div className="space-y-4">
      <PageHeader
        title={ticket.subject}
        description={ticket.customerName}
        backTo="/crm/tickets"
        breadcrumbs={[
          { label: 'CRM' },
          { label: 'Tickets', href: '/crm/tickets' },
          { label: ticket.subject },
        ]}
        actions={
          <StatusBadge variant={TICKET_STATUS_VARIANT[ticket.status]} dot>
            {TICKET_STATUS_LABEL[ticket.status]}
          </StatusBadge>
        }
      />
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <CardTitle>What happened</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-text-secondary">
              {ticket.description || 'No details yet.'}
            </p>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                label="Account"
                value={
                  <Link
                    to={`/crm/customers/${ticket.customerId}`}
                    className="text-primary hover:underline"
                  >
                    {ticket.customerName}
                  </Link>
                }
              />
              <Field
                label="Priority"
                value={
                  <StatusBadge
                    variant={TICKET_PRIORITY_VARIANT[ticket.priority]}
                  >
                    {TICKET_PRIORITY_LABEL[ticket.priority]}
                  </StatusBadge>
                }
              />
              <Field label="Owner" value={ticket.ownerName} />
              <Field label="Opened" value={displayDateTime(ticket.createdAt)} />
              <Field label="Updated" value={displayDateTime(ticket.updatedAt)} />
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Next step</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-text-secondary">
              Update the queue status, then go back to the account if you need
              people, deals, or history.
            </p>
            <PermissionGate permission="crm.leads.manage">
              <div className="flex flex-col gap-2">
                {ticket.status !== 'open' ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => mutation.mutate('open')}
                  >
                    Reopen
                  </Button>
                ) : null}
                {ticket.status !== 'pending' ? (
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => mutation.mutate('pending')}
                  >
                    Mark waiting
                  </Button>
                ) : null}
                {ticket.status !== 'resolved' ? (
                  <Button
                    type="button"
                    onClick={() => mutation.mutate('resolved')}
                  >
                    Resolve
                  </Button>
                ) : null}
              </div>
            </PermissionGate>
            <Button type="button" variant="ghost" asChild>
              <Link to={`/crm/customers/${ticket.customerId}`}>
                Open account
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
