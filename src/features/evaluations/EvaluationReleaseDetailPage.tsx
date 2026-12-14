import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { Users } from 'lucide-react'
import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  closeEvaluationRelease,
  evaluationKeys,
  fetchEvaluationRelease,
  fetchReleaseResponses,
} from '@/api/evaluations'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  EvaluationReleaseStatusBadge,
  EvaluationResponseStatusBadge,
} from '@/features/evaluations/evaluation-status'
import { canReleaseEvaluation } from '@/features/evaluations/evaluation-rules'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'
import type { EvaluationResponse } from '@/types/evaluation'

export function EvaluationReleaseDetailPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { tenant } = useTenant()
  const queryClient = useQueryClient()

  const releaseQuery = useQuery({
    queryKey: evaluationKeys.release(tenant.id, id),
    queryFn: () => fetchEvaluationRelease(tenant.id, id),
    enabled: Boolean(id),
  })

  const responsesQuery = useQuery({
    queryKey: evaluationKeys.responses(tenant.id, id),
    queryFn: () => fetchReleaseResponses(tenant.id, user!, id),
    enabled: Boolean(user && id),
  })

  const closeMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return closeEvaluationRelease(tenant.id, user, id)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: evaluationKeys.all })
      toast.success('Questionnaire closed')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const columns = useMemo<ColumnDef<EvaluationResponse>[]>(
    () => [
      { accessorKey: 'employeeName', header: 'Employee' },
      {
        accessorKey: 'assignedReviewerName',
        header: 'Reviewer',
      },
      {
        accessorKey: 'submittedAt',
        header: 'Submitted',
        cell: ({ row }) =>
          row.original.submittedAt
            ? new Date(row.original.submittedAt).toLocaleString()
            : '—',
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <EvaluationResponseStatusBadge status={row.original.status} />
        ),
      },
      {
        id: 'preview',
        header: 'Answers',
        cell: ({ row }) => {
          const answers = row.original.answers
          const rating = answers.find((a) => a.ratingValue !== undefined)
          const texts = answers.filter((a) => a.textValue?.trim()).length
          return (
            <span className="text-sm text-text-secondary">
              {rating?.ratingValue !== undefined
                ? `Rating ${rating.ratingValue}`
                : 'No rating'}
              {texts ? ` · ${texts} text` : ''}
            </span>
          )
        },
      },
    ],
    [],
  )

  if (releaseQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (releaseQuery.isError || !releaseQuery.data) {
    return (
      <QueryError
        message={
          releaseQuery.error instanceof Error
            ? releaseQuery.error.message
            : undefined
        }
        onRetry={() => void releaseQuery.refetch()}
      />
    )
  }

  const release = releaseQuery.data
  const canClose =
    user &&
    canReleaseEvaluation(user) &&
    release.status === 'released'

  return (
    <div className="space-y-6">
      <PageHeader
        title={release.title}
        description={`${release.cadence} · ${new Date(release.opensAt).toLocaleString()} → ${new Date(release.closesAt).toLocaleString()}`}
        backTo="/evaluations/hr"
        actions={
          <div className="flex items-center gap-2">
            <EvaluationReleaseStatusBadge status={release.status} />
            {canClose ? (
              <Button
                variant="ghost"
                size="sm"
                disabled={closeMutation.isPending}
                onClick={() => closeMutation.mutate()}
              >
                {closeMutation.isPending ? 'Closing…' : 'Close window'}
              </Button>
            ) : null}
          </div>
        }
      />

      {release.description ? (
        <p className="text-sm text-text-secondary">{release.description}</p>
      ) : null}

      <div>
        <h2 className="mb-2 text-sm font-semibold text-text-primary">
          Questions ({release.questions.length})
        </h2>
        <ul className="space-y-1 text-sm text-text-secondary">
          {release.questions.map((q) => (
            <li key={q.id}>
              {q.prompt}{' '}
              <span className="text-text-muted">
                ({q.type}
                {q.required ? ', required' : ''}
                {q.type === 'rating'
                  ? `, ${q.ratingMin ?? 1}–${q.ratingMax ?? 5}`
                  : ''}
                )
              </span>
            </li>
          ))}
        </ul>
      </div>

      <div>
        <h2 className="mb-3 text-sm font-semibold text-text-primary">
          Submitted responses
        </h2>
        <DataTable
          columns={columns}
          data={responsesQuery.data ?? []}
          getRowId={(row) => row.id}
          isLoading={responsesQuery.isLoading}
          isError={responsesQuery.isError}
          error={
            responsesQuery.error instanceof Error
              ? responsesQuery.error
              : null
          }
          onRetry={() => void responsesQuery.refetch()}
          empty={{
            icon: Users,
            title: 'No responses in your queue',
            description:
              'You only see submissions assigned to you (HR Head also oversees employees + HR officers). Your own never appears here.',
          }}
        />
      </div>
    </div>
  )
}
