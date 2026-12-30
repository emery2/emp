import type {
  CrmActivityType,
  CrmTicketPriority,
  CrmTicketStatus,
  CustomerAccountType,
  CustomerStatus,
  StatusBadgeVariant,
} from '@/types'
import { format, parseISO } from 'date-fns'
import { formatDate } from '@/lib/formatters'

export const ACCOUNT_TYPES: {
  value: CustomerAccountType
  label: string
  hint: string
}[] = [
  {
    value: 'agency',
    label: 'Agency / client',
    hint: 'Retainers, campaigns, and client stakeholders',
  },
  {
    value: 'technology',
    label: 'Technology',
    hint: 'Accounts, subscriptions, and product users',
  },
  {
    value: 'industrial',
    label: 'Industrial',
    hint: 'Plants, sites, and distributors',
  },
  {
    value: 'corporate',
    label: 'Corporate',
    hint: 'Accounts and stakeholder groups',
  },
  {
    value: 'other',
    label: 'Other',
    hint: 'Any organization that does not fit the types above',
  },
]

export const ACCOUNT_TYPE_LABEL: Record<CustomerAccountType, string> = {
  agency: 'Agency / client',
  technology: 'Technology',
  industrial: 'Industrial',
  corporate: 'Corporate',
  other: 'Other',
}

export const ACCOUNT_STATUS_LABEL: Record<CustomerStatus, string> = {
  active: 'Active',
  at_risk: 'Needs attention',
  churned: 'Lost',
}

export const ACCOUNT_STATUS_VARIANT: Record<CustomerStatus, StatusBadgeVariant> =
  {
    active: 'success',
    at_risk: 'warning',
    churned: 'danger',
  }

export const TICKET_STATUS_LABEL: Record<CrmTicketStatus, string> = {
  open: 'Open',
  pending: 'Waiting',
  resolved: 'Resolved',
}

export const TICKET_STATUS_VARIANT: Record<CrmTicketStatus, StatusBadgeVariant> =
  {
    open: 'warning',
    pending: 'info',
    resolved: 'success',
  }

export const TICKET_PRIORITY_LABEL: Record<CrmTicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
}

export const TICKET_PRIORITY_VARIANT: Record<
  CrmTicketPriority,
  StatusBadgeVariant
> = {
  low: 'neutral',
  medium: 'info',
  high: 'danger',
}

export const ACTIVITY_TYPE_LABEL: Record<CrmActivityType, string> = {
  call: 'Call',
  email: 'Email',
  meeting: 'Meeting',
  note: 'Note',
  document: 'Document',
}

export function accountTypeLabel(type?: CustomerAccountType | string): string {
  if (type && type in ACCOUNT_TYPE_LABEL) {
    return ACCOUNT_TYPE_LABEL[type as CustomerAccountType]
  }
  return ACCOUNT_TYPE_LABEL.other
}

export function displayDate(value?: string | null): string {
  if (!value) return '—'
  try {
    return formatDate(value)
  } catch {
    return value
  }
}

export function displayDateTime(value?: string | null): string {
  if (!value) return '—'
  try {
    return format(parseISO(value), 'MMM d, yyyy · HH:mm')
  } catch {
    return value
  }
}
