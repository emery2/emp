import { delay } from '@/mocks/delay'
import { deals, leads, pipelineStages } from '@/mocks/crm'
import { apiEnabled, apiFetch } from '@/api/client'
import { mockCrmRepository } from '@/shared/repositories/crm-repository'
import {
  isRetentionQueueItem,
  retentionBucket,
} from '@/features/customers/crm-rules'
import type {
  Contact,
  CrmActivity,
  CrmActivityType,
  CrmTicket,
  CrmTicketPriority,
  CrmTicketStatus,
  Customer,
  CustomerAccountType,
  CustomerStatus,
  Deal,
  Lead,
  PaginatedResult,
  PipelineStage,
} from '@/types'
import type { AppUser } from '@/types/access'

export const crmKeys = {
  all: ['crm'] as const,
  leads: (q: string) => ['leads', q] as const,
  contacts: (tenantId: string, q: string) =>
    ['contacts', tenantId, q] as const,
  contact: (tenantId: string, id: string) =>
    ['contacts', 'detail', tenantId, id] as const,
  customers: (tenantId: string, q: string) =>
    [...crmKeys.all, 'customers', tenantId, q] as const,
  customer: (tenantId: string, id: string) =>
    [...crmKeys.all, 'customer', tenantId, id] as const,
  activities: (tenantId: string, customerId: string) =>
    [...crmKeys.all, 'activities', tenantId, customerId] as const,
  tickets: (tenantId: string, scope: string) =>
    [...crmKeys.all, 'tickets', tenantId, scope] as const,
  ticket: (tenantId: string, id: string) =>
    [...crmKeys.all, 'ticket', tenantId, id] as const,
  retention: (tenantId: string) =>
    [...crmKeys.all, 'retention', tenantId] as const,
  pipeline: ['pipeline'] as const,
}

type ApiLead = {
  id: string
  name: string
  company: string
  email: string
  phone: string
  source: string
  status: Lead['status']
  owner_name: string
  estimated_value: number
  created_at: string
}

function mapLead(l: ApiLead): Lead {
  return {
    id: l.id,
    name: l.name,
    company: l.company,
    email: l.email,
    phone: l.phone,
    source: l.source,
    status: l.status,
    ownerName: l.owner_name,
    estimatedValue: Number(l.estimated_value),
    createdAt: l.created_at,
  }
}

export async function fetchLeads(params: {
  q?: string
  status?: Lead['status'] | 'all'
  page?: number
  pageSize?: number
}): Promise<PaginatedResult<Lead>> {
  if (apiEnabled()) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.status) qs.set('status', params.status)
    qs.set('page', String(params.page ?? 0))
    qs.set('page_size', String(params.pageSize ?? 25))
    const res = await apiFetch<{
      data: ApiLead[]
      total: number
      page: number
      page_size: number
    }>(`/crm/leads?${qs}`)
    return {
      data: res.data.map(mapLead),
      total: res.total,
      page: res.page,
      pageSize: res.page_size,
    }
  }
  await delay()
  const q = (params.q ?? '').toLowerCase()
  const filtered = leads.filter((lead) => {
    if (params.status && params.status !== 'all' && lead.status !== params.status) {
      return false
    }
    if (!q) return true
    return `${lead.name} ${lead.company} ${lead.email} ${lead.status}`
      .toLowerCase()
      .includes(q)
  })
  const page = params.page ?? 0
  const pageSize = params.pageSize ?? 25
  const start = page * pageSize
  return {
    data: filtered.slice(start, start + pageSize),
    total: filtered.length,
    page,
    pageSize,
  }
}

type ApiContact = {
  id: string
  customer_id?: string | null
  first_name: string
  last_name: string
  email: string
  phone: string
  company: string
  title: string
  owner_name: string
  status: Contact['status']
  lifetime_value: number
  last_activity_at?: string | null
  notes?: string | null
}

function mapContact(c: ApiContact): Contact {
  return {
    id: c.id,
    customerId: c.customer_id ?? undefined,
    firstName: c.first_name,
    lastName: c.last_name,
    email: c.email,
    phone: c.phone,
    company: c.company,
    title: c.title,
    ownerName: c.owner_name,
    status: c.status,
    lifetimeValue: Number(c.lifetime_value),
    lastActivityAt: c.last_activity_at ?? '',
    notes: c.notes ?? undefined,
  }
}

export async function fetchContacts(
  tenantId: string,
  params: {
    q?: string
    status?: Contact['status'] | 'all'
  },
): Promise<Contact[]> {
  if (apiEnabled()) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.status) qs.set('status', params.status)
    const rows = await apiFetch<ApiContact[]>(`/crm/contacts?${qs}`)
    return rows.map(mapContact)
  }
  await delay()
  const q = (params.q ?? '').toLowerCase()
  return mockCrmRepository.listContacts(tenantId).filter((c) => {
    if (params.status && params.status !== 'all' && c.status !== params.status) {
      return false
    }
    if (!q) return true
    return `${c.firstName} ${c.lastName} ${c.company} ${c.email}`
      .toLowerCase()
      .includes(q)
  })
}

export async function fetchContact(
  tenantId: string,
  id: string,
): Promise<Contact> {
  if (apiEnabled()) {
    return mapContact(await apiFetch<ApiContact>(`/crm/contacts/${id}`))
  }
  await delay()
  const contact = mockCrmRepository.getContact(tenantId, id)
  if (!contact) throw new Error('Contact not found')
  return contact
}

export async function createContact(
  tenantId: string,
  actor: AppUser,
  input: {
    firstName: string
    lastName: string
    email: string
    phone: string
    company: string
    title: string
    customerId?: string
    notes?: string
  },
): Promise<Contact> {
  if (apiEnabled()) {
    return mapContact(
      await apiFetch<ApiContact>('/crm/contacts', {
        method: 'POST',
        body: JSON.stringify({
          first_name: input.firstName,
          last_name: input.lastName,
          email: input.email,
          phone: input.phone,
          company: input.company,
          title: input.title,
          customer_id: input.customerId,
          notes: input.notes,
        }),
      }),
    )
  }
  await delay(160)
  const contact: Contact = {
    id: mockCrmRepository.createContactId(),
    tenantId,
    customerId: input.customerId,
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email,
    phone: input.phone,
    company: input.company,
    title: input.title,
    ownerName: `${actor.firstName} ${actor.lastName}`,
    status: 'active',
    lifetimeValue: 0,
    lastActivityAt: new Date().toISOString().slice(0, 10),
    notes: input.notes,
  }
  return mockCrmRepository.saveContact(contact)
}

type ApiCustomer = {
  id: string
  name: string
  email: string
  phone: string
  status: CustomerStatus
  account_type?: CustomerAccountType | string | null
  owner_user_id?: string | null
  owner_name?: string
  lifetime_value?: number
  health_score?: number
  renewal_date?: string | null
  last_activity_at?: string | null
  notes?: string | null
  created_at?: string
}

function mapAccountType(
  value: CustomerAccountType | string | null | undefined,
): CustomerAccountType {
  if (
    value === 'agency' ||
    value === 'technology' ||
    value === 'industrial' ||
    value === 'corporate' ||
    value === 'other'
  ) {
    return value
  }
  return 'other'
}

function mapCustomer(c: ApiCustomer, tenantId: string): Customer {
  return {
    id: c.id,
    tenantId,
    name: c.name,
    email: c.email,
    phone: c.phone,
    ownerName: c.owner_name ?? '',
    status: c.status,
    accountType: mapAccountType(c.account_type),
    lifetimeValue: Number(c.lifetime_value ?? 0),
    healthScore: Number(c.health_score ?? 70),
    renewalDate: c.renewal_date ?? '',
    lastActivityAt: c.last_activity_at ?? '',
    notes: c.notes ?? undefined,
    createdAt: c.created_at ?? '',
  }
}

function matchesCustomerQuery(customer: Customer, q: string): boolean {
  if (!q) return true
  return `${customer.name} ${customer.email} ${customer.ownerName} ${customer.accountType}`
    .toLowerCase()
    .includes(q)
}

export async function fetchCustomers(
  tenantId: string,
  params: { q?: string; status?: CustomerStatus | 'all' } = {},
): Promise<Customer[]> {
  if (apiEnabled()) {
    const rows = await apiFetch<ApiCustomer[]>('/crm/customers')
    const q = (params.q ?? '').toLowerCase()
    return rows
      .map((c) => mapCustomer(c, tenantId))
      .filter((c) => {
        if (
          params.status &&
          params.status !== 'all' &&
          retentionBucket(c) !== params.status
        ) {
          return false
        }
        return matchesCustomerQuery(c, q)
      })
  }
  await delay()
  const q = (params.q ?? '').toLowerCase()
  return mockCrmRepository.listCustomers(tenantId).filter((c) => {
    if (
      params.status &&
      params.status !== 'all' &&
      retentionBucket(c) !== params.status
    ) {
      return false
    }
    return matchesCustomerQuery(c, q)
  })
}

export async function fetchCustomer(
  tenantId: string,
  id: string,
): Promise<Customer> {
  if (apiEnabled()) {
    return mapCustomer(
      await apiFetch<ApiCustomer>(`/crm/customers/${id}`),
      tenantId,
    )
  }
  await delay()
  const customer = mockCrmRepository.getCustomer(tenantId, id)
  if (!customer) throw new Error('Account not found')
  return customer
}

export async function createCustomer(
  tenantId: string,
  actor: AppUser,
  input: {
    name: string
    email: string
    phone: string
    renewalDate?: string
    notes?: string
    accountType?: CustomerAccountType
  },
): Promise<Customer> {
  const accountType = mapAccountType(input.accountType)
  if (apiEnabled()) {
    return mapCustomer(
      await apiFetch<ApiCustomer>('/crm/customers', {
        method: 'POST',
        body: JSON.stringify({
          name: input.name,
          email: input.email,
          phone: input.phone,
          renewal_date: input.renewalDate || null,
          notes: input.notes,
          account_type: accountType,
        }),
      }),
      tenantId,
    )
  }
  await delay(160)
  const now = new Date().toISOString()
  const customer: Customer = {
    id: mockCrmRepository.createCustomerId(),
    tenantId,
    name: input.name,
    email: input.email,
    phone: input.phone,
    ownerName: `${actor.firstName} ${actor.lastName}`,
    status: 'active',
    accountType,
    lifetimeValue: 0,
    healthScore: 70,
    renewalDate: input.renewalDate ?? '',
    lastActivityAt: now.slice(0, 10),
    notes: input.notes,
    createdAt: now,
  }
  return mockCrmRepository.saveCustomer(customer)
}

export async function updateCustomer(
  tenantId: string,
  id: string,
  patch: {
    name?: string
    email?: string
    phone?: string
    status?: CustomerStatus
    accountType?: CustomerAccountType
    renewalDate?: string
    notes?: string
    healthScore?: number
  },
): Promise<Customer> {
  if (apiEnabled()) {
    return mapCustomer(
      await apiFetch<ApiCustomer>(`/crm/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: patch.name,
          email: patch.email,
          phone: patch.phone,
          status: patch.status,
          account_type: patch.accountType,
          renewal_date: patch.renewalDate || undefined,
          notes: patch.notes,
          health_score: patch.healthScore,
        }),
      }),
      tenantId,
    )
  }
  await delay(120)
  const customer = mockCrmRepository.getCustomer(tenantId, id)
  if (!customer) throw new Error('Account not found')
  return mockCrmRepository.saveCustomer({
    ...customer,
    ...patch,
    accountType: patch.accountType
      ? mapAccountType(patch.accountType)
      : customer.accountType,
  })
}

export async function updateCustomerStatus(
  tenantId: string,
  id: string,
  status: CustomerStatus,
): Promise<Customer> {
  if (apiEnabled()) {
    return mapCustomer(
      await apiFetch<ApiCustomer>(`/crm/customers/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
      tenantId,
    )
  }
  await delay(120)
  const customer = mockCrmRepository.getCustomer(tenantId, id)
  if (!customer) throw new Error('Account not found')
  return mockCrmRepository.saveCustomer({ ...customer, status })
}

type ApiActivity = {
  id: string
  customer_id: string
  contact_id?: string | null
  type: CrmActivityType
  subject: string
  body: string
  actor_name: string
  at: string
}

function mapActivity(a: ApiActivity, tenantId: string): CrmActivity {
  return {
    id: a.id,
    tenantId,
    customerId: a.customer_id,
    contactId: a.contact_id ?? undefined,
    type: a.type,
    subject: a.subject,
    body: a.body,
    actorName: a.actor_name,
    at: a.at,
  }
}

export async function fetchActivities(
  tenantId: string,
  customerId: string,
): Promise<CrmActivity[]> {
  if (apiEnabled()) {
    const rows = await apiFetch<ApiActivity[]>(
      `/crm/activities?customer_id=${customerId}`,
    )
    return rows.map((a) => mapActivity(a, tenantId))
  }
  await delay()
  return mockCrmRepository.listActivities(tenantId, customerId)
}

export async function logActivity(
  tenantId: string,
  actor: AppUser,
  input: {
    customerId: string
    contactId?: string
    type: CrmActivityType
    subject: string
    body: string
  },
): Promise<CrmActivity> {
  if (apiEnabled()) {
    return mapActivity(
      await apiFetch<ApiActivity>('/crm/activities', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: input.customerId,
          contact_id: input.contactId,
          type: input.type,
          subject: input.subject,
          body: input.body,
        }),
      }),
      tenantId,
    )
  }
  await delay(140)
  const customer = mockCrmRepository.getCustomer(tenantId, input.customerId)
  if (!customer) throw new Error('Account not found')
  const at = new Date().toISOString()
  mockCrmRepository.saveCustomer({
    ...customer,
    lastActivityAt: at.slice(0, 10),
  })
  if (input.contactId) {
    const contact = mockCrmRepository.getContact(tenantId, input.contactId)
    if (contact) {
      mockCrmRepository.saveContact({
        ...contact,
        lastActivityAt: at.slice(0, 10),
      })
    }
  }
  return mockCrmRepository.saveActivity({
    id: mockCrmRepository.createActivityId(),
    tenantId,
    customerId: input.customerId,
    contactId: input.contactId,
    type: input.type,
    subject: input.subject,
    body: input.body,
    actorName: `${actor.firstName} ${actor.lastName}`,
    at,
  })
}

type ApiTicket = {
  id: string
  customer_id: string
  customer_name: string
  contact_id?: string | null
  subject: string
  description: string
  status: CrmTicketStatus
  priority: CrmTicketPriority
  owner_name: string
  created_at: string
  updated_at: string
}

function mapTicket(t: ApiTicket, tenantId: string): CrmTicket {
  return {
    id: t.id,
    tenantId,
    customerId: t.customer_id,
    customerName: t.customer_name,
    contactId: t.contact_id ?? undefined,
    subject: t.subject,
    description: t.description,
    status: t.status,
    priority: t.priority,
    ownerName: t.owner_name,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
  }
}

export async function fetchTickets(
  tenantId: string,
  customerId?: string,
): Promise<CrmTicket[]> {
  if (apiEnabled()) {
    const qs = customerId ? `?customer_id=${customerId}` : ''
    const rows = await apiFetch<ApiTicket[]>(`/crm/tickets${qs}`)
    return rows.map((t) => mapTicket(t, tenantId))
  }
  await delay()
  return mockCrmRepository.listTickets(tenantId, customerId)
}

export async function fetchTicket(
  tenantId: string,
  id: string,
): Promise<CrmTicket> {
  if (apiEnabled()) {
    return mapTicket(await apiFetch<ApiTicket>(`/crm/tickets/${id}`), tenantId)
  }
  await delay()
  const ticket = mockCrmRepository.getTicket(tenantId, id)
  if (!ticket) throw new Error('Ticket not found')
  return ticket
}

export async function createTicket(
  tenantId: string,
  actor: AppUser,
  input: {
    customerId: string
    contactId?: string
    subject: string
    description: string
    priority: CrmTicketPriority
  },
): Promise<CrmTicket> {
  if (apiEnabled()) {
    return mapTicket(
      await apiFetch<ApiTicket>('/crm/tickets', {
        method: 'POST',
        body: JSON.stringify({
          customer_id: input.customerId,
          contact_id: input.contactId,
          subject: input.subject,
          description: input.description,
          priority: input.priority,
        }),
      }),
      tenantId,
    )
  }
  await delay(160)
  const customer = mockCrmRepository.getCustomer(tenantId, input.customerId)
  if (!customer) throw new Error('Account not found')
  const now = new Date().toISOString()
  const ticket = mockCrmRepository.saveTicket({
    id: mockCrmRepository.createTicketId(),
    tenantId,
    customerId: customer.id,
    customerName: customer.name,
    contactId: input.contactId,
    subject: input.subject,
    description: input.description,
    status: 'open',
    priority: input.priority,
    ownerName: `${actor.firstName} ${actor.lastName}`,
    createdAt: now,
    updatedAt: now,
  })
  await logActivity(tenantId, actor, {
    customerId: customer.id,
    contactId: input.contactId,
    type: 'note',
    subject: `Ticket opened: ${input.subject}`,
    body: input.description,
  })
  return ticket
}

export async function updateTicketStatus(
  tenantId: string,
  id: string,
  status: CrmTicketStatus,
): Promise<CrmTicket> {
  if (apiEnabled()) {
    return mapTicket(
      await apiFetch<ApiTicket>(`/crm/tickets/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      }),
      tenantId,
    )
  }
  await delay(120)
  const ticket = mockCrmRepository.getTicket(tenantId, id)
  if (!ticket) throw new Error('Ticket not found')
  return mockCrmRepository.saveTicket({
    ...ticket,
    status,
    updatedAt: new Date().toISOString(),
  })
}

export async function fetchRetentionQueue(
  tenantId: string,
): Promise<Customer[]> {
  const customers = await fetchCustomers(tenantId)
  return customers.filter((c) => isRetentionQueueItem(c))
}

export async function fetchPipeline(): Promise<{
  stages: PipelineStage[]
  deals: Deal[]
}> {
  if (apiEnabled()) {
    const res = await apiFetch<{
      stages: Array<{
        id: string
        title: string
        order: number
        wip_limit?: number | null
      }>
      deals: Array<{
        id: string
        title: string
        company: string
        stage_id: string
        value: number
        owner_name: string
        probability: number
        expected_close_date?: string | null
        status?: string
      }>
    }>('/crm/pipeline')
    return {
      stages: res.stages.map((s) => ({
        id: s.id,
        title: s.title,
        order: s.order,
        wipLimit: s.wip_limit ?? undefined,
      })),
      deals: res.deals.map((d) => ({
        id: d.id,
        title: d.title,
        company: d.company,
        stageId: d.stage_id,
        value: Number(d.value),
        ownerName: d.owner_name,
        probability: d.probability,
        expectedCloseDate: d.expected_close_date ?? '',
      })),
    }
  }
  await delay()
  return { stages: pipelineStages, deals: [...deals] }
}

export async function moveDeal(
  dealId: string,
  stageId: string,
): Promise<Deal> {
  if (apiEnabled()) {
    const d = await apiFetch<{
      id: string
      title: string
      company: string
      stage_id: string
      value: number
      owner_name: string
      probability: number
      expected_close_date?: string | null
    }>(`/crm/opportunities/${dealId}/move`, {
      method: 'POST',
      body: JSON.stringify({ stage_id: stageId }),
    })
    return {
      id: d.id,
      title: d.title,
      company: d.company,
      stageId: d.stage_id,
      value: Number(d.value),
      ownerName: d.owner_name,
      probability: d.probability,
      expectedCloseDate: d.expected_close_date ?? '',
    }
  }
  await delay(200)
  const deal = deals.find((d) => d.id === dealId)
  if (!deal) throw new Error('Deal not found')
  deal.stageId = stageId
  return { ...deal }
}
