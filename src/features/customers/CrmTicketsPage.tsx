import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { LifeBuoy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import {
  createTicket,
  crmKeys,
  fetchCustomers,
  fetchTickets,
} from '@/api/crm'
import { PermissionGate } from '@/access/guards'
import { DataTable } from '@/components/shared/DataTable'
import { FilterBar } from '@/components/shared/FilterBar'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  TICKET_PRIORITY_LABEL,
  TICKET_PRIORITY_VARIANT,
  TICKET_STATUS_LABEL,
  TICKET_STATUS_VARIANT,
  displayDate,
} from '@/features/customers/crm-copy'
import { FormSelect } from '@/features/customers/crm-fields'
import { useAuth } from '@/hooks/useAuth'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useTenant } from '@/hooks/useTenant'
import type {
  CrmTicket,
  CrmTicketPriority,
  CrmTicketStatus,
} from '@/types'

export function CrmTicketsPage() {
  const { tenant } = useTenant()
  const { user } = useAuth()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | CrmTicketStatus>('all')
  const [priority, setPriority] = useState<'all' | CrmTicketPriority>('all')
  const debounced = useDebouncedValue(search)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({
    customerId: '',
    subject: '',
    description: '',
    priority: 'medium' as CrmTicketPriority,
  })

  const query = useQuery({
    queryKey: crmKeys.tickets(tenant.id, 'all'),
    queryFn: () => fetchTickets(tenant.id),
  })
  const customersQuery = useQuery({
    queryKey: crmKeys.customers(tenant.id, 'all'),
    queryFn: () => fetchCustomers(tenant.id),
  })

  const rows = useMemo(() => {
    const q = debounced.toLowerCase()
    return (query.data ?? []).filter((ticket) => {
      if (status !== 'all' && ticket.status !== status) return false
      if (priority !== 'all' && ticket.priority !== priority) return false
      if (!q) return true
      return `${ticket.subject} ${ticket.customerName} ${ticket.ownerName}`
        .toLowerCase()
        .includes(q)
    })
  }, [query.data, debounced, status, priority])

  const mutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      if (!form.customerId) throw new Error('Choose an account')
      return createTicket(tenant.id, user, form)
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success('Ticket opened')
      setCreating(false)
      setForm({
        customerId: '',
        subject: '',
        description: '',
        priority: 'medium',
      })
      navigate(`/crm/tickets/${created.id}`)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const columns = useMemo<ColumnDef<CrmTicket>[]>(
    () => [
      {
        accessorKey: 'subject',
        header: 'Ticket',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.subject}</p>
            <p className="text-xs text-text-muted">
              Updated {displayDate(row.original.updatedAt)}
            </p>
          </div>
        ),
      },
      {
        accessorKey: 'customerName',
        header: 'Account',
        cell: ({ row }) => (
          <Link
            to={`/crm/customers/${row.original.customerId}`}
            className="text-primary hover:underline"
            onClick={(event) => event.stopPropagation()}
          >
            {row.original.customerName}
          </Link>
        ),
      },
      {
        accessorKey: 'priority',
        header: 'Priority',
        cell: ({ row }) => (
          <StatusBadge variant={TICKET_PRIORITY_VARIANT[row.original.priority]}>
            {TICKET_PRIORITY_LABEL[row.original.priority]}
          </StatusBadge>
        ),
      },
      { accessorKey: 'ownerName', header: 'Owner' },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <StatusBadge variant={TICKET_STATUS_VARIANT[row.original.status]} dot>
            {TICKET_STATUS_LABEL[row.original.status]}
          </StatusBadge>
        ),
      },
    ],
    [],
  )

  return (
    <div>
      <PageHeader
        title="Tickets"
        description="Support queue across accounts. Filter by status, then open the account if you need the full history."
        actions={
          <PermissionGate permission="crm.leads.manage">
            <Button type="button" onClick={() => setCreating((v) => !v)}>
              {creating ? 'Cancel' : 'Open ticket'}
            </Button>
          </PermissionGate>
        }
      />
      {creating ? (
        <form
          className="mb-4 grid gap-3 bg-surface p-4 sm:grid-cols-2"
          onSubmit={(e) => {
            e.preventDefault()
            mutation.mutate()
          }}
        >
          <FormSelect
            id="ticket-account"
            label="Account"
            value={form.customerId}
            onChange={(value) => setForm({ ...form, customerId: value })}
          >
            <option value="">Choose an account</option>
            {(customersQuery.data ?? []).map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </FormSelect>
          <FormSelect
            id="ticket-priority"
            label="Priority"
            value={form.priority}
            onChange={(value) =>
              setForm({ ...form, priority: value as CrmTicketPriority })
            }
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </FormSelect>
          <div className="sm:col-span-2">
            <Label htmlFor="ticket-subject">What happened?</Label>
            <Input
              id="ticket-subject"
              required
              value={form.subject}
              onChange={(e) => setForm({ ...form, subject: e.target.value })}
            />
          </div>
          <div className="sm:col-span-2">
            <Label htmlFor="ticket-desc">Details</Label>
            <Input
              id="ticket-desc"
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>
          <Button type="submit" disabled={mutation.isPending}>
            Open ticket
          </Button>
        </form>
      ) : null}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Search tickets or accounts…',
        }}
        facets={[
          {
            id: 'status',
            label: 'Status',
            value: status,
            onChange: (value) => setStatus(value as typeof status),
            options: [
              { value: 'all', label: 'All statuses' },
              { value: 'open', label: 'Open' },
              { value: 'pending', label: 'Waiting' },
              { value: 'resolved', label: 'Resolved' },
            ],
          },
          {
            id: 'priority',
            label: 'Priority',
            value: priority,
            onChange: (value) => setPriority(value as typeof priority),
            options: [
              { value: 'all', label: 'All priorities' },
              { value: 'high', label: 'High' },
              { value: 'medium', label: 'Medium' },
              { value: 'low', label: 'Low' },
            ],
          },
        ]}
        activeCount={
          (search ? 1 : 0) +
          (status !== 'all' ? 1 : 0) +
          (priority !== 'all' ? 1 : 0)
        }
        onClearAll={() => {
          setSearch('')
          setStatus('all')
          setPriority('all')
        }}
      />
      <DataTable
        columns={columns}
        data={rows}
        getRowId={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error instanceof Error ? query.error : null}
        onRetry={() => void query.refetch()}
        onRowClick={(row) => navigate(`/crm/tickets/${row.id}`)}
        empty={{
          icon: LifeBuoy,
          title: 'No tickets in this view',
          description:
            'Open a ticket from an account, or create one here and link it to the account.',
          primaryAction: {
            label: 'Open ticket',
            onClick: () => setCreating(true),
          },
          secondaryAction: {
            label: 'Browse accounts',
            onClick: () => navigate('/crm/customers'),
          },
        }}
      />
    </div>
  )
}
