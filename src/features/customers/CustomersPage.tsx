import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Building2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { createCustomer, crmKeys, fetchCustomers } from '@/api/crm'
import { PermissionGate } from '@/access/guards'
import { DataTable } from '@/components/shared/DataTable'
import { FilterBar } from '@/components/shared/FilterBar'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  ACCOUNT_STATUS_LABEL,
  ACCOUNT_STATUS_VARIANT,
  ACCOUNT_TYPE_LABEL,
  ACCOUNT_TYPES,
  displayDate,
} from '@/features/customers/crm-copy'
import { FormSelect } from '@/features/customers/crm-fields'
import { retentionBucket } from '@/features/customers/crm-rules'
import { useAuth } from '@/hooks/useAuth'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useTenant } from '@/hooks/useTenant'
import { formatCurrency } from '@/lib/formatters'
import type {
  Customer,
  CustomerAccountType,
  CustomerStatus,
} from '@/types'

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  renewalDate: '',
  accountType: 'corporate' as CustomerAccountType,
}

export function CustomersPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const { tenant } = useTenant()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | CustomerStatus>('all')
  const [accountType, setAccountType] = useState<'all' | CustomerAccountType>(
    'all',
  )
  const debounced = useDebouncedValue(search)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState(emptyForm)

  const query = useQuery({
    queryKey: crmKeys.customers(tenant.id, `${debounced}:${status}`),
    queryFn: () => fetchCustomers(tenant.id, { q: debounced, status }),
  })

  const rows = useMemo(() => {
    const data = query.data ?? []
    if (accountType === 'all') return data
    return data.filter((row) => row.accountType === accountType)
  }, [query.data, accountType])

  const mutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return createCustomer(tenant.id, user, form)
    },
    onSuccess: (created) => {
      void queryClient.invalidateQueries({ queryKey: crmKeys.all })
      toast.success('Account created')
      setCreating(false)
      setForm(emptyForm)
      navigate(`/crm/customers/${created.id}`)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Account',
        cell: ({ row }) => (
          <p className="font-medium">{row.original.name}</p>
        ),
      },
      {
        accessorKey: 'accountType',
        header: 'Type',
        cell: ({ row }) => ACCOUNT_TYPE_LABEL[row.original.accountType],
      },
      { accessorKey: 'ownerName', header: 'Owner' },
      {
        accessorKey: 'lifetimeValue',
        header: 'Value',
        cell: ({ row }) => formatCurrency(row.original.lifetimeValue),
      },
      {
        id: 'retention',
        header: 'Health',
        cell: ({ row }) => {
          const bucket = retentionBucket(row.original)
          return (
            <StatusBadge variant={ACCOUNT_STATUS_VARIANT[bucket]} dot>
              {ACCOUNT_STATUS_LABEL[bucket]}
            </StatusBadge>
          )
        },
      },
      {
        accessorKey: 'renewalDate',
        header: 'Renewal',
        cell: ({ row }) => displayDate(row.original.renewalDate),
      },
    ],
    [],
  )

  const typeHint =
    ACCOUNT_TYPES.find((item) => item.value === form.accountType)?.hint ?? ''

  return (
    <div>
      <PageHeader
        title="Accounts"
        description="Clients, accounts, plants, and stakeholder groups. Open a record for people, deals, tickets, and follow-up."
        actions={
          <PermissionGate
            permissions={['crm.leads.manage', 'crm.opportunities.manage']}
          >
            <Button type="button" onClick={() => setCreating((v) => !v)}>
              {creating ? 'Cancel' : 'Add account'}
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
          <div>
            <Label htmlFor="cust-name">Account name</Label>
            <Input
              id="cust-name"
              required
              placeholder="Company, client, or site"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <FormSelect
            id="cust-type"
            label="Account type"
            value={form.accountType}
            onChange={(value) =>
              setForm({ ...form, accountType: value as CustomerAccountType })
            }
          >
            {ACCOUNT_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </FormSelect>
          <p className="text-xs text-text-muted sm:col-span-2">{typeHint}</p>
          <div>
            <Label htmlFor="cust-email">Email</Label>
            <Input
              id="cust-email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="cust-phone">Phone</Label>
            <Input
              id="cust-phone"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
            />
          </div>
          <div>
            <Label htmlFor="cust-renewal">Renewal date</Label>
            <Input
              id="cust-renewal"
              type="date"
              value={form.renewalDate}
              onChange={(e) =>
                setForm({ ...form, renewalDate: e.target.value })
              }
            />
          </div>
          <div className="flex items-end">
            <Button type="submit" disabled={mutation.isPending}>
              Save account
            </Button>
          </div>
        </form>
      ) : null}
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Search accounts…',
        }}
        facets={[
          {
            id: 'status',
            label: 'Health',
            value: status,
            onChange: (value) => setStatus(value as typeof status),
            options: [
              { value: 'all', label: 'All health' },
              { value: 'active', label: 'Active' },
              { value: 'at_risk', label: 'Needs attention' },
              { value: 'churned', label: 'Lost' },
            ],
          },
          {
            id: 'type',
            label: 'Type',
            value: accountType,
            onChange: (value) =>
              setAccountType(value as typeof accountType),
            options: [
              { value: 'all', label: 'All types' },
              ...ACCOUNT_TYPES.map((item) => ({
                value: item.value,
                label: item.label,
              })),
            ],
          },
        ]}
        activeCount={
          (search ? 1 : 0) +
          (status !== 'all' ? 1 : 0) +
          (accountType !== 'all' ? 1 : 0)
        }
        onClearAll={() => {
          setSearch('')
          setStatus('all')
          setAccountType('all')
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
        onRowClick={(row) => navigate(`/crm/customers/${row.id}`)}
        empty={{
          icon: Building2,
          title: 'No accounts yet',
          description:
            'Add a client, account, plant, or stakeholder group to start the relationship.',
          primaryAction: {
            label: 'Add account',
            onClick: () => setCreating(true),
          },
        }}
      />
    </div>
  )
}
