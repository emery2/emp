import { StatusBadge } from '@/components/shared/StatusBadge'
import type { StatusBadgeVariant } from '@/types'
import type {
  EvaluationReleaseStatus,
  EvaluationResponseStatus,
} from '@/types/evaluation'

const releaseVariant: Record<EvaluationReleaseStatus, StatusBadgeVariant> = {
  draft: 'neutral',
  released: 'info',
  closed: 'neutral',
}

const responseVariant: Record<EvaluationResponseStatus, StatusBadgeVariant> = {
  draft: 'neutral',
  submitted: 'success',
}

export function EvaluationReleaseStatusBadge({
  status,
}: {
  status: EvaluationReleaseStatus
}) {
  return (
    <StatusBadge variant={releaseVariant[status]} dot>
      {status}
    </StatusBadge>
  )
}

export function EvaluationResponseStatusBadge({
  status,
}: {
  status: EvaluationResponseStatus
}) {
  return (
    <StatusBadge variant={responseVariant[status]} dot>
      {status}
    </StatusBadge>
  )
}
