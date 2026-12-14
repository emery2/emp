import { hasPermission } from '@/access/evaluate'
import { findUserById } from '@/mocks/users'
import type { AppUser } from '@/types/access'
import type {
  EvaluationAnswer,
  EvaluationQuestion,
  EvaluationRelease,
  EvaluationResponse,
} from '@/types/evaluation'

export function canReleaseEvaluation(actor: AppUser): boolean {
  return hasPermission(actor, 'evaluations.release')
}

export function canRespondToEvaluation(actor: AppUser): boolean {
  return hasPermission(actor, 'evaluations.respond')
}

export function canViewEvaluationResponses(actor: AppUser): boolean {
  return hasPermission(actor, 'evaluations.view.hr')
}

export function isHrOfficer(user: AppUser): boolean {
  return user.roleIds.includes('hr_officer')
}

export function isHrHead(user: AppUser): boolean {
  return user.roleIds.includes('hr_head')
}

/** HR Officer or HR Head (People Ops). */
export function isHrStaff(user: AppUser): boolean {
  return isHrOfficer(user) || isHrHead(user)
}

function displayName(user: AppUser): string {
  return `${user.firstName} ${user.lastName}`
}

/**
 * Reviewer chain (aligned with PRD leave SoD for HR):
 * - Non-HR employees → HR Officer (fallback HR Head)
 * - HR Officer → HR Head
 * - HR Head → Organization Administrator (fallback CEO)
 */
export function resolveEvaluationReviewer(
  subject: AppUser,
): { id: string; name: string } {
  if (isHrHead(subject)) {
    const admin = findUserById('user-admin')
    if (admin && admin.id !== subject.id) {
      return { id: admin.id, name: displayName(admin) }
    }
    const ceo = findUserById('user-ceo')
    if (ceo && ceo.id !== subject.id) {
      return { id: ceo.id, name: displayName(ceo) }
    }
    throw new Error('No eligible reviewer for HR Head evaluation')
  }

  if (isHrOfficer(subject) || isHrStaff(subject)) {
    const head = findUserById('user-hr-head')
    if (head && head.id !== subject.id) {
      return { id: head.id, name: displayName(head) }
    }
    const admin = findUserById('user-admin')
    if (admin && admin.id !== subject.id) {
      return { id: admin.id, name: displayName(admin) }
    }
    throw new Error('No eligible reviewer for HR staff evaluation')
  }

  const hr = findUserById('user-hr')
  if (hr && hr.id !== subject.id) {
    return { id: hr.id, name: displayName(hr) }
  }
  const head = findUserById('user-hr-head')
  if (head && head.id !== subject.id) {
    return { id: head.id, name: displayName(head) }
  }
  throw new Error('No eligible evaluation reviewer')
}

export function evaluationReviewerLabel(subject: AppUser): string {
  if (isHrHead(subject)) {
    return 'Organization Administrator (not another HR officer)'
  }
  if (isHrOfficer(subject) || isHrStaff(subject)) {
    return 'HR Head'
  }
  return 'HR Officer'
}

export function canViewEvaluationResponse(
  actor: AppUser,
  response: EvaluationResponse,
): boolean {
  if (!canViewEvaluationResponses(actor)) return false
  if (response.employeeUserId === actor.id) return false
  if (response.assignedReviewerId === actor.id) return true

  // HR Head oversees employees + HR officers; never peers into HR Head→Admin chain.
  if (isHrHead(actor)) {
    const subject = findUserById(response.employeeUserId)
    return !subject || !isHrHead(subject)
  }

  return false
}

export function isReleaseOpen(
  release: EvaluationRelease,
  now: Date = new Date(),
): boolean {
  if (release.status !== 'released') return false
  const t = now.getTime()
  return (
    t >= new Date(release.opensAt).getTime() &&
    t <= new Date(release.closesAt).getTime()
  )
}

export function assertCanRelease(actor: AppUser): void {
  if (!canReleaseEvaluation(actor)) {
    throw new Error('Missing evaluations.release permission')
  }
}

export function assertCanRespond(
  actor: AppUser,
  release: EvaluationRelease,
  existing?: EvaluationResponse,
): void {
  if (!canRespondToEvaluation(actor)) {
    throw new Error('Missing evaluations.respond permission')
  }
  if (!isReleaseOpen(release)) {
    throw new Error('This questionnaire is not open for responses')
  }
  if (existing?.status === 'submitted') {
    throw new Error('You already submitted this questionnaire')
  }
}

export function validateQuestions(questions: EvaluationQuestion[]): void {
  if (!questions.length) {
    throw new Error('Add at least one question')
  }
  for (const q of questions) {
    if (!q.prompt.trim()) {
      throw new Error('Every question needs a prompt')
    }
    if (q.type === 'rating') {
      const min = q.ratingMin ?? 1
      const max = q.ratingMax ?? 5
      if (min > max) {
        throw new Error(`Invalid rating scale on: ${q.prompt}`)
      }
    }
  }
}

export function validateAnswers(
  questions: EvaluationQuestion[],
  answers: EvaluationAnswer[],
): void {
  const byId = new Map(answers.map((a) => [a.questionId, a]))
  for (const q of questions) {
    const answer = byId.get(q.id)
    if (q.required && !answer) {
      throw new Error(`Missing answer for: ${q.prompt}`)
    }
    if (!answer) continue
    if (q.type === 'rating') {
      const min = q.ratingMin ?? 1
      const max = q.ratingMax ?? 5
      if (
        answer.ratingValue === undefined ||
        answer.ratingValue < min ||
        answer.ratingValue > max
      ) {
        throw new Error(`Rating for "${q.prompt}" must be between ${min} and ${max}`)
      }
    }
    if (q.type === 'text' && q.required && !answer.textValue?.trim()) {
      throw new Error(`Text required for: ${q.prompt}`)
    }
  }
}

export function assertCanClose(actor: AppUser, release: EvaluationRelease): void {
  assertCanRelease(actor)
  if (release.status !== 'released') {
    throw new Error('Only released questionnaires can be closed')
  }
}
