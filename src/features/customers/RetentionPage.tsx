import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { HeartPulse } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { crmKeys, fetchRetentionQueue } from '@/api/crm'
import { DataTable } from '@/components/shared/DataTable'
import { FilterBar } from '@/components/shared/FilterBar'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  ACCOUNT_STATUS_LABEL,
  ACCOUNT_STATUS_VARIANT,
  ACCOUNT_TYPES,
  accountTypeLabel,
  displayDate,
} from '@/features/customers/crm-copy'
import {
  retentionBucket,
  retentionReason,
} from '@/features/customers/crm-rules'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useTenant } from '@/hooks/useTenant'
import type { Customer, CustomerAccountType, CustomerStatus } from '@/types'

export function RetentionPage() {
  const { tenant } = useTenant()
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState<'all' | Exclude<CustomerStatus, 'active'>>(
    'all',
  )
  const [accountType, setAccountType] = useState<'all' | CustomerAccountType>(
    'all',
  )
  const debounced = useDebouncedValue(search)
  const query = useQuery({
    queryKey: crmKeys.retention(tenant.id),
    queryFn: () => fetchRetentionQueue(tenant.id),
  })

  const rows = useMemo(() => {
    const q = debounced.toLowerCase()
    return (query.data ?? []).filter((customer) => {
      const bucket = retentionBucket(customer)
      if (status !== 'all' && bucket !== status) return false
      if (accountType !== 'all' && customer.accountType !== accountType) {
        return false
      }
      if (!q) return true
      return `${customer.name} ${customer.ownerName} ${retentionReason(customer)}`
        .toLowerCase()
        .includes(q)
    })
  }, [query.data, debounced, status, accountType])

  const columns = useMemo<ColumnDef<Customer>[]>(
    () => [
      {
        accessorKey: 'name',
        header: 'Account',
        cell: ({ row }) => (
          <div>
            <p className="font-medium">{row.original.name}</p>
            <p className="text-xs text-text-muted">
              {accountTypeLabel(row.original.accountType)}
            </p>
          </div>
        ),
      },
      { accessorKey: 'ownerName', header: 'Owner' },
      {
        id: 'bucket',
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
        id: 'reason',
        header: 'Why',
        cell: ({ row }) => retentionReason(row.original),
      },
      {
        accessorKey: 'lastActivityAt',
        header: 'Last activity',
        cell: ({ row }) => displayDate(row.original.lastActivityAt),
      },
      {
        accessorKey: 'renewalDate',
        header: 'Renewal',
        cell: ({ row }) => displayDate(row.original.renewalDate),
      },
    ],
    [],
  )

  return (
    <div>
      <PageHeader
        title="Retention"
        description="Accounts that need a follow-up: flagged, quiet, lost, or renewing soon. Open the account to log the next step."
      />
      <FilterBar
        search={{
          value: search,
          onChange: setSearch,
          placeholder: 'Search accounts or reasons…',
        }}
        facets={[
          {
            id: 'status',
            label: 'Health',
            value: status,
            onChange: (value) => setStatus(value as typeof status),
            options: [
              { value: 'all', label: 'All follow-ups' },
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
          icon: HeartPulse,
          title: 'No accounts need follow-up',
          description:
            'Active accounts with recent activity and no near renewal stay off this queue.',
          primaryAction: {
            label: 'Browse accounts',
            onClick: () => navigate('/crm/customers'),
          },
        }}
      />
    </div>
  )
}
