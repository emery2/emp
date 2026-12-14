import { delay } from '@/mocks/delay'
import { mockFeatureConfigRepository } from '@/shared/repositories/feature-config-repository'
import {
  createEvaluationReleaseId,
  createEvaluationResponseId,
  mockEvaluationRepository,
} from '@/shared/repositories/evaluation-repository'
import { can } from '@/shared/policy/can'
import {
  assertCanClose,
  assertCanRelease,
  assertCanRespond,
  canViewEvaluationResponse,
  isReleaseOpen,
  resolveEvaluationReviewer,
  validateAnswers,
  validateQuestions,
} from '@/features/evaluations/evaluation-rules'
import type { AppUser } from '@/types/access'
import type {
  EvaluationAnswer,
  EvaluationCadence,
  EvaluationQuestion,
  EvaluationRelease,
  EvaluationResponse,
} from '@/types/evaluation'
import { DEFAULT_EVALUATION_QUESTIONS } from '@/types/evaluation'
import {
  notifyEvaluationReleased,
  notifyEvaluationSubmitted,
} from '@/shared/notifications/notify'

export const evaluationKeys = {
  all: ['evaluations'] as const,
  releases: (tenantId: string) =>
    [...evaluationKeys.all, 'releases', tenantId] as const,
  release: (tenantId: string, id: string) =>
    [...evaluationKeys.all, 'release', tenantId, id] as const,
  myInbox: (tenantId: string, userId: string) =>
    [...evaluationKeys.all, 'inbox', tenantId, userId] as const,
  myResponse: (tenantId: string, releaseId: string, userId: string) =>
    [...evaluationKeys.all, 'mine', tenantId, releaseId, userId] as const,
  responses: (tenantId: string, releaseId: string) =>
    [...evaluationKeys.all, 'responses', tenantId, releaseId] as const,
}

function requireFeature(actor: AppUser, tenantId: string, action: string): void {
  if (
    !can(actor, action, 'evaluation', {
      tenantId,
      moduleId: 'hr',
      featureKey: 'hr.evaluations',
    })
  ) {
    throw new Error('Evaluations are not available on your plan or permission')
  }
}

export async function fetchEvaluationReleases(
  tenantId: string,
): Promise<EvaluationRelease[]> {
  await delay(80)
  return mockEvaluationRepository.listReleases(tenantId)
}

export async function fetchEvaluationRelease(
  tenantId: string,
  id: string,
): Promise<EvaluationRelease> {
  await delay(60)
  const release = mockEvaluationRepository.getRelease(tenantId, id)
  if (!release) throw new Error('Evaluation questionnaire not found')
  return release
}

export async function createAndReleaseEvaluation(
  tenantId: string,
  actor: AppUser,
  input: {
    title: string
    description?: string
    cadence: EvaluationCadence
    opensAt: string
    closesAt: string
    questions?: EvaluationQuestion[]
  },
): Promise<EvaluationRelease> {
  await delay(200)
  requireFeature(actor, tenantId, 'release')
  assertCanRelease(actor)

  if (!input.title.trim()) throw new Error('Title is required')
  if (new Date(input.closesAt) <= new Date(input.opensAt)) {
    throw new Error('Close date must be after open date')
  }

  const config = mockFeatureConfigRepository.getCurrentConfig(
    tenantId,
    'hr.evaluations',
  )
  const now = new Date().toISOString()
  const questions = (input.questions?.length
    ? input.questions
    : DEFAULT_EVALUATION_QUESTIONS
  ).map((q) => ({
    ...q,
    prompt: q.prompt.trim(),
    ratingMin:
      q.type === 'rating' ? (q.ratingMin ?? config.config.ratingMin) : undefined,
    ratingMax:
      q.type === 'rating' ? (q.ratingMax ?? config.config.ratingMax) : undefined,
  }))
  validateQuestions(questions)

  const release: EvaluationRelease = {
    id: createEvaluationReleaseId(),
    tenantId,
    title: input.title.trim(),
    description: input.description?.trim() ?? '',
    cadence: input.cadence,
    status: 'released',
    opensAt: input.opensAt,
    closesAt: input.closesAt,
    questions,
    createdByUserId: actor.id,
    createdByName: `${actor.firstName} ${actor.lastName}`,
    releasedAt: now,
    createdAt: now,
    updatedAt: now,
    configVersionId: config.id,
  }
  const saved = mockEvaluationRepository.saveRelease(release)
  notifyEvaluationReleased({
    tenantId,
    releaseId: saved.id,
    title: saved.title,
    cadence: saved.cadence,
    actorUserId: actor.id,
  })
  return saved
}

export async function closeEvaluationRelease(
  tenantId: string,
  actor: AppUser,
  releaseId: string,
): Promise<EvaluationRelease> {
  await delay(150)
  requireFeature(actor, tenantId, 'release')
  const release = mockEvaluationRepository.getRelease(tenantId, releaseId)
  if (!release) throw new Error('Questionnaire not found')
  assertCanClose(actor, release)
  const now = new Date().toISOString()
  return mockEvaluationRepository.saveRelease({
    ...release,
    status: 'closed',
    closedAt: now,
    updatedAt: now,
  })
}

export async function fetchMyEvaluationResponse(
  tenantId: string,
  releaseId: string,
  userId: string,
): Promise<EvaluationResponse | null> {
  await delay(50)
  return (
    mockEvaluationRepository.getResponse(tenantId, releaseId, userId) ?? null
  )
}

export async function submitEvaluationResponse(
  tenantId: string,
  actor: AppUser,
  releaseId: string,
  answers: EvaluationAnswer[],
): Promise<EvaluationResponse> {
  await delay(200)
  requireFeature(actor, tenantId, 'respond')
  const release = mockEvaluationRepository.getRelease(tenantId, releaseId)
  if (!release) throw new Error('Questionnaire not found')
  const existing = mockEvaluationRepository.getResponse(
    tenantId,
    releaseId,
    actor.id,
  )
  assertCanRespond(actor, release, existing ?? undefined)
  validateAnswers(release.questions, answers)

  const reviewer = resolveEvaluationReviewer(actor)
  const now = new Date().toISOString()
  const response: EvaluationResponse = {
    id: existing?.id ?? createEvaluationResponseId(),
    tenantId,
    releaseId,
    employeeUserId: actor.id,
    employeeName: `${actor.firstName} ${actor.lastName}`,
    departmentId: actor.departmentId,
    status: 'submitted',
    answers,
    assignedReviewerId: reviewer.id,
    assignedReviewerName: reviewer.name,
    submittedAt: now,
    createdAt: existing?.createdAt ?? now,
    updatedAt: now,
  }
  const saved = mockEvaluationRepository.saveResponse(response)
  notifyEvaluationSubmitted({
    tenantId,
    releaseId,
    releaseTitle: release.title,
    employeeName: saved.employeeName,
    reviewerUserId: reviewer.id,
  })
  return saved
}

export async function fetchReleaseResponses(
  tenantId: string,
  actor: AppUser,
  releaseId: string,
): Promise<EvaluationResponse[]> {
  await delay(80)
  if (
    !can(actor, 'view', 'evaluation', {
      tenantId,
      moduleId: 'hr',
      featureKey: 'hr.evaluations',
      permission: 'evaluations.view.hr',
    })
  ) {
    throw new Error('Not allowed to view evaluation responses')
  }
  return mockEvaluationRepository
    .listResponses(tenantId, releaseId)
    .filter((r) => r.status === 'submitted')
    .filter((r) => canViewEvaluationResponse(actor, r))
}

export async function fetchEmployeeOpenEvaluations(
  tenantId: string,
  actor: AppUser,
): Promise<
  Array<{ release: EvaluationRelease; response: EvaluationResponse | null }>
> {
  await delay(80)
  requireFeature(actor, tenantId, 'respond')
  return mockEvaluationRepository
    .listReleases(tenantId)
    .filter((r) => r.status === 'released' || r.status === 'closed')
    .map((release) => ({
      release,
      response:
        mockEvaluationRepository.getResponse(tenantId, release.id, actor.id) ??
        null,
    }))
}

export { isReleaseOpen }
