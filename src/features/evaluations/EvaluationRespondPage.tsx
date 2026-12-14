import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  evaluationKeys,
  fetchEvaluationRelease,
  fetchMyEvaluationResponse,
  isReleaseOpen,
  submitEvaluationResponse,
} from '@/api/evaluations'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { RatingBar } from '@/features/evaluations/RatingBar'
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
import { featureConfigDefaults } from '@/modules/feature-schemas'
import type { EvaluationAnswer } from '@/types/evaluation'

export function EvaluationRespondPage() {
  const { id = '' } = useParams()
  const { user } = useAuth()
  const { tenant } = useTenant()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const ratingLabels = featureConfigDefaults('hr.evaluations').ratingLabels

  const releaseQuery = useQuery({
    queryKey: evaluationKeys.release(tenant.id, id),
    queryFn: () => fetchEvaluationRelease(tenant.id, id),
    enabled: Boolean(id),
  })

  const responseQuery = useQuery({
    queryKey: evaluationKeys.myResponse(tenant.id, id, user?.id ?? ''),
    queryFn: () => fetchMyEvaluationResponse(tenant.id, id, user!.id),
    enabled: Boolean(user && id),
  })

  const release = releaseQuery.data
  const existing = responseQuery.data

  const [answers, setAnswers] = useState<Record<string, EvaluationAnswer>>({})

  const answerMap = useMemo(() => {
    if (existing?.answers?.length) {
      return Object.fromEntries(
        existing.answers.map((a) => [a.questionId, a]),
      )
    }
    return answers
  }, [existing, answers])

  const reviewerHint = useMemo(() => {
    if (!user) return null
    if (existing?.assignedReviewerName) {
      return existing.assignedReviewerName
    }
    try {
      return resolveEvaluationReviewer(user).name
    } catch {
      return evaluationReviewerLabel(user)
    }
  }, [user, existing])

  const mutation = useMutation({
    mutationFn: () => {
      if (!user || !release) throw new Error('Not ready')
      const payload = release.questions.map((q) => {
        const a = answers[q.id] ?? { questionId: q.id }
        return { ...a, questionId: q.id }
      })
      return submitEvaluationResponse(tenant.id, user, id, payload)
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: evaluationKeys.all })
      toast.success('Evaluation submitted')
      navigate('/evaluations/mine')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (releaseQuery.isLoading || responseQuery.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (releaseQuery.isError || !release) {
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

  const submitted = existing?.status === 'submitted'
  const open = isReleaseOpen(release)
  const readOnly = submitted || !open

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader
        title={release.title}
        description={
          release.description ||
          `${release.cadence} questionnaire · closes ${new Date(release.closesAt).toLocaleString()}`
        }
        backTo="/evaluations/mine"
        actions={
          <div className="flex items-center gap-2">
            <EvaluationReleaseStatusBadge status={release.status} />
            {submitted ? (
              <EvaluationResponseStatusBadge status="submitted" />
            ) : null}
          </div>
        }
      />

      {reviewerHint ? (
        <p className="text-sm text-text-secondary">
          Reviewed by <span className="text-text-primary">{reviewerHint}</span>
          {user ? (
            <span className="text-text-muted">
              {' '}
              · {evaluationReviewerLabel(user)}
            </span>
          ) : null}
        </p>
      ) : null}

      {!open && !submitted ? (
        <p className="text-sm text-warning">
          This questionnaire is not open for responses.
        </p>
      ) : null}

      <form
        className="space-y-6 bg-surface p-4"
        onSubmit={(e) => {
          e.preventDefault()
          if (!readOnly) mutation.mutate()
        }}
        noValidate
      >
        {release.questions.map((q) => {
          const current = answerMap[q.id]
          return (
            <div key={q.id} className="space-y-2">
              <Label htmlFor={q.id}>
                {q.prompt}
                {q.required ? (
                  <span className="text-danger"> *</span>
                ) : null}
              </Label>
              {q.type === 'rating' ? (
                <RatingBar
                  id={q.id}
                  min={q.ratingMin ?? 1}
                  max={q.ratingMax ?? 5}
                  value={current?.ratingValue}
                  labels={ratingLabels}
                  disabled={readOnly}
                  onChange={(value) => {
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: { questionId: q.id, ratingValue: value },
                    }))
                  }}
                />
              ) : (
                <textarea
                  id={q.id}
                  rows={3}
                  disabled={readOnly}
                  className="flex w-full bg-surface-hover px-3 py-2 text-sm"
                  value={current?.textValue ?? ''}
                  onChange={(e) => {
                    setAnswers((prev) => ({
                      ...prev,
                      [q.id]: {
                        questionId: q.id,
                        textValue: e.target.value,
                      },
                    }))
                  }}
                />
              )}
            </div>
          )
        })}

        {readOnly ? (
          <p className="text-sm text-text-muted">
            {submitted
              ? `Submitted ${existing?.submittedAt ? new Date(existing.submittedAt).toLocaleString() : ''}`
              : 'Read-only'}
          </p>
        ) : (
          <Button type="submit" disabled={mutation.isPending}>
            {mutation.isPending ? 'Submitting…' : 'Submit evaluation'}
          </Button>
        )}
      </form>
    </div>
  )
}
