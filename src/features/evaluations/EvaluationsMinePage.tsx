import { useQuery } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ClipboardList } from 'lucide-react'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  evaluationKeys,
  fetchEmployeeOpenEvaluations,
  isReleaseOpen,
} from '@/api/evaluations'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { StatusBadge } from '@/components/shared/StatusBadge'
import {
  evaluationReviewerLabel,
  resolveEvaluationReviewer,
} from '@/features/evaluations/evaluation-rules'
import {
  EvaluationReleaseStatusBadge,
  EvaluationResponseStatusBadge,
} from '@/features/evaluations/evaluation-status'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'
import type { EvaluationRelease, EvaluationResponse } from '@/types/evaluation'

type Row = {
  release: EvaluationRelease
  response: EvaluationResponse | null
}

export function EvaluationsMinePage() {
  const { user } = useAuth()
  const { tenant } = useTenant()
  const navigate = useNavigate()

  const query = useQuery({
    queryKey: evaluationKeys.myInbox(tenant.id, user?.id ?? ''),
    queryFn: () => fetchEmployeeOpenEvaluations(tenant.id, user!),
    enabled: Boolean(user),
  })

  const columns = useMemo<ColumnDef<Row>[]>(
    () => [
      {
        id: 'title',
        header: 'Questionnaire',
        cell: ({ row }) => row.original.release.title,
      },
      {
        id: 'cadence',
        header: 'Cadence',
        cell: ({ row }) => row.original.release.cadence,
      },
      {
        id: 'window',
        header: 'Closes',
        cell: ({ row }) =>
          new Date(row.original.release.closesAt).toLocaleString(),
      },
      {
        id: 'releaseStatus',
        header: 'Release',
        cell: ({ row }) => (
          <EvaluationReleaseStatusBadge status={row.original.release.status} />
        ),
      },
      {
        id: 'reviewer',
        header: 'Reviewed by',
        cell: ({ row }) => {
          if (row.original.response?.assignedReviewerName) {
            return row.original.response.assignedReviewerName
          }
          if (!user) return '—'
          try {
            return resolveEvaluationReviewer(user).name
          } catch {
            return evaluationReviewerLabel(user)
          }
        },
      },
      {
        id: 'myStatus',
        header: 'Your response',
        cell: ({ row }) => {
          const { release, response } = row.original
          if (response?.status === 'submitted') {
            return <EvaluationResponseStatusBadge status="submitted" />
          }
          if (isReleaseOpen(release)) {
            return (
              <StatusBadge variant="warning" dot>
                due
              </StatusBadge>
            )
          }
          return (
            <StatusBadge variant="neutral" dot>
              closed
            </StatusBadge>
          )
        },
      },
    ],
    [user],
  )

  return (
    <div className="space-y-4">
      <PageHeader
        title="My evaluations"
        description={
          user
            ? `Questionnaires from HR. Your reviewer: ${evaluationReviewerLabel(user)}.`
            : 'Weekly and monthly questionnaires released by HR.'
        }
      />
      <DataTable
        columns={columns}
        data={query.data ?? []}
        getRowId={(row) => row.release.id}
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error instanceof Error ? query.error : null}
        onRetry={() => void query.refetch()}
        onRowClick={(row) => navigate(`/evaluations/${row.release.id}`)}
        empty={{
          icon: ClipboardList,
          title: 'Nothing assigned',
          description: 'When HR releases a questionnaire, it shows up here.',
        }}
      />
    </div>
  )
}
