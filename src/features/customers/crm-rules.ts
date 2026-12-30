import type { Customer, CrmTicket } from '@/types'

const DAY_MS = 86_400_000

export function daysSince(iso: string, now: Date = new Date()): number {
  if (!iso) return Number.POSITIVE_INFINITY
  return Math.floor((now.getTime() - new Date(iso).getTime()) / DAY_MS)
}

export function daysUntil(iso: string, now: Date = new Date()): number {
  if (!iso) return Number.POSITIVE_INFINITY
  return Math.ceil((new Date(iso).getTime() - now.getTime()) / DAY_MS)
}

/** Retention bucket for a customer record. Explicit churned/at_risk wins. */
export function retentionBucket(
  customer: Customer,
  now: Date = new Date(),
): Customer['status'] {
  if (customer.status === 'churned') return 'churned'
  if (customer.status === 'at_risk') return 'at_risk'
  if (daysSince(customer.lastActivityAt, now) >= 60) return 'at_risk'
  if (daysUntil(customer.renewalDate, now) <= 45) return 'at_risk'
  return 'active'
}

export function isRetentionQueueItem(
  customer: Customer,
  now: Date = new Date(),
): boolean {
  return retentionBucket(customer, now) !== 'active'
}

/** Why an account is on the retention queue. */
export function retentionReason(
  customer: Customer,
  now: Date = new Date(),
): string {
  if (customer.status === 'churned') return 'Marked as lost'
  if (customer.status === 'at_risk') return 'Flagged as needing attention'
  if (daysSince(customer.lastActivityAt, now) >= 60) {
    return 'No activity in 60+ days'
  }
  if (daysUntil(customer.renewalDate, now) <= 45) {
    return 'Renewal within 45 days'
  }
  return 'On track'
}

export type AccountNextAction = {
  id: string
  label: string
  detail: string
}

export function nextAccountActions(input: {
  customer: Customer
  contactCount: number
  openTicketCount: number
  now?: Date
}): AccountNextAction[] {
  const now = input.now ?? new Date()
  const actions: AccountNextAction[] = []
  if (input.contactCount === 0) {
    actions.push({
      id: 'add-contact',
      label: 'Add a person',
      detail: 'Link a stakeholder so the team knows who to call.',
    })
  }
  if (input.openTicketCount > 0) {
    actions.push({
      id: 'review-tickets',
      label: 'Review open tickets',
      detail: `${input.openTicketCount} ticket${input.openTicketCount === 1 ? '' : 's'} still open.`,
    })
  }
  const bucket = retentionBucket(input.customer, now)
  if (bucket !== 'active') {
    actions.push({
      id: 'log-checkin',
      label: 'Log a check-in',
      detail: retentionReason(input.customer, now),
    })
  } else if (daysUntil(input.customer.renewalDate, now) <= 45) {
    actions.push({
      id: 'plan-renewal',
      label: 'Plan the renewal',
      detail: 'Renewal is inside 45 days.',
    })
  }
  if (actions.length === 0) {
    actions.push({
      id: 'log-note',
      label: 'Log recent work',
      detail: 'Keep the relationship log current.',
    })
  }
  return actions.slice(0, 3)
}

export function openTicketsForCustomer(
  tickets: CrmTicket[],
  customerId: string,
): CrmTicket[] {
  return tickets.filter(
    (t) => t.customerId === customerId && t.status !== 'resolved',
  )
}

export function assertSameTenant(
  tenantId: string,
  recordTenantId: string,
): void {
  if (tenantId !== recordTenantId) {
    throw new Error('Record is outside this tenant')
  }
}
