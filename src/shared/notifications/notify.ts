import { toast } from 'sonner'
import { hasPermission } from '@/access/evaluate'
import { readSessionUser } from '@/mocks/auth'
import { readIntegrationsSnapshot } from '@/mocks/integrations'
import { listAllUsers } from '@/mocks/users'
import { mockNotificationRepository } from '@/shared/repositories/notification-repository'
import type { EmailRoutingEventId } from '@/types/integrations'

function routingEnabled(eventId: EmailRoutingEventId): boolean {
  const rule = readIntegrationsSnapshot().emailRouting.find(
    (r) => r.id === eventId,
  )
  return !rule || rule.enabled
}

/**
 * Push an in-app notification and, if the recipient is the active session user,
 * show a toast popup immediately.
 */
export function notifyUser(input: {
  tenantId: string
  userId: string
  title: string
  body: string
  href?: string
  /** Skip toast even for active user (still stores in bell). */
  silent?: boolean
}): void {
  const n = mockNotificationRepository.push({
    ...input,
    popup: !input.silent,
  })

  const session = readSessionUser()
  if (
    !input.silent &&
    session?.id === input.userId &&
    session.isActive
  ) {
    toast(n.title, {
      description: n.body,
      action: n.href
        ? {
            label: 'Open',
            onClick: () => {
              window.location.assign(n.href!)
            },
          }
        : undefined,
    })
    mockNotificationRepository.consumePendingPopups(
      input.tenantId,
      input.userId,
    )
  }
}

/** Flush queued popups for the active user (e.g. after demo user switch). */
export function flushNotificationPopups(tenantId: string, userId: string): void {
  const pending = mockNotificationRepository.consumePendingPopups(
    tenantId,
    userId,
  )
  for (const n of pending) {
    toast(n.title, {
      description: n.body,
      action: n.href
        ? {
            label: 'Open',
            onClick: () => {
              window.location.assign(n.href!)
            },
          }
        : undefined,
    })
  }
}

export function notifyEvaluationReleased(input: {
  tenantId: string
  releaseId: string
  title: string
  cadence: string
  actorUserId: string
}): void {
  if (!routingEnabled('hr.evaluation_released')) return

  const recipients = listAllUsers().filter(
    (u) =>
      u.isActive &&
      u.id !== input.actorUserId &&
      hasPermission(u, 'evaluations.respond'),
  )

  for (const user of recipients) {
    notifyUser({
      tenantId: input.tenantId,
      userId: user.id,
      title: 'New evaluation questionnaire',
      body: `${input.title} (${input.cadence}) is open — submit while the window is open.`,
      href: `/evaluations/${input.releaseId}`,
    })
  }
}

export function notifyEvaluationSubmitted(input: {
  tenantId: string
  releaseId: string
  releaseTitle: string
  employeeName: string
  reviewerUserId: string
}): void {
  if (!routingEnabled('hr.evaluation_submitted')) return

  notifyUser({
    tenantId: input.tenantId,
    userId: input.reviewerUserId,
    title: 'Evaluation submitted',
    body: `${input.employeeName} submitted “${input.releaseTitle}”.`,
    href: `/evaluations/hr/${input.releaseId}`,
  })
}
