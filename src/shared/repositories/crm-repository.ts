import { contacts as seedContacts } from '@/mocks/crm'
import { storageGet, storageSet } from '@/shared/repositories/storage'
import type {
  Contact,
  CrmActivity,
  CrmTicket,
  Customer,
  CustomerAccountType,
} from '@/types'

const STORAGE_KEY = 'emp-crm-accounts-v2'
const NORF = 'tenant-norf'

interface CrmStore {
  customers: Customer[]
  contacts: Contact[]
  activities: CrmActivity[]
  tickets: CrmTicket[]
}

function normalizeAccountType(
  value: CustomerAccountType | string | undefined,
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

function normalizeCustomer(customer: Customer): Customer {
  return {
    ...customer,
    accountType: normalizeAccountType(customer.accountType),
  }
}

function seed(): CrmStore {
  const customers: Customer[] = [
    {
      id: 'cust-northline',
      tenantId: NORF,
      name: 'Northline Studio',
      email: 'hello@northline.example',
      phone: '+1 415 555 0188',
      ownerName: 'Amara Diallo',
      status: 'active',
      accountType: 'agency',
      lifetimeValue: 84000,
      healthScore: 78,
      renewalDate: '2027-04-01',
      lastActivityAt: '2026-12-18',
      notes: 'Retainer client. Monthly campaign reviews with the brand team.',
      createdAt: '2026-02-11T09:00:00.000Z',
    },
    {
      id: 'cust-brightpath',
      tenantId: NORF,
      name: 'BrightPath Solutions',
      email: 'ops@brightpath.example',
      phone: '+34 93 555 0400',
      ownerName: 'Elena Rossi',
      status: 'active',
      accountType: 'corporate',
      lifetimeValue: 246000,
      healthScore: 82,
      renewalDate: '2027-03-01',
      lastActivityAt: '2026-12-20',
      notes: 'Corporate account. Stakeholder group covers ops, finance, and IT.',
      createdAt: '2025-11-02T09:00:00.000Z',
    },
    {
      id: 'cust-fjordtech',
      tenantId: NORF,
      name: 'FjordTech AS',
      email: 'cto@fjordtech.example',
      phone: '+47 22 555 0330',
      ownerName: 'Amara Diallo',
      status: 'at_risk',
      accountType: 'technology',
      lifetimeValue: 98000,
      healthScore: 48,
      renewalDate: '2027-01-15',
      lastActivityAt: '2026-08-01',
      notes: 'Subscription account. Quiet since August. Expansion still open.',
      createdAt: '2026-01-14T09:00:00.000Z',
    },
    {
      id: 'cust-atlas',
      tenantId: NORF,
      name: 'Atlas Manufacturing',
      email: 'plant@atlasmfg.example',
      phone: '+351 21 555 0144',
      ownerName: 'Carlos Mendez',
      status: 'active',
      accountType: 'industrial',
      lifetimeValue: 88000,
      healthScore: 71,
      renewalDate: '2027-06-01',
      lastActivityAt: '2026-12-12',
      notes: 'Plant and distributor network. Pilot running at the Porto site.',
      createdAt: '2026-09-05T09:00:00.000Z',
    },
    {
      id: 'cust-cedar',
      tenantId: NORF,
      name: 'Cedar Health',
      email: 'people@cedarhealth.example',
      phone: '+44 20 5550 7788',
      ownerName: 'Elena Rossi',
      status: 'churned',
      accountType: 'corporate',
      lifetimeValue: 32000,
      healthScore: 12,
      renewalDate: '2026-09-01',
      lastActivityAt: '2026-07-02',
      notes: 'Did not renew. Keep history for the stakeholder group.',
      createdAt: '2025-06-20T09:00:00.000Z',
    },
  ]

  const customerByCompany: Record<string, string> = {
    'BrightPath Solutions': 'cust-brightpath',
    'FjordTech AS': 'cust-fjordtech',
    'Cedar Health': 'cust-cedar',
    'Northline Studio': 'cust-northline',
    'Atlas Manufacturing': 'cust-atlas',
  }

  const extraContacts: Contact[] = [
    {
      id: 'contact-4',
      tenantId: NORF,
      customerId: 'cust-northline',
      firstName: 'Maya',
      lastName: 'Chen',
      email: 'maya.chen@northline.example',
      phone: '+1 415 555 0190',
      company: 'Northline Studio',
      title: 'Client partner',
      ownerName: 'Amara Diallo',
      status: 'active',
      lifetimeValue: 84000,
      lastActivityAt: '2026-12-18',
      notes: 'Owns the retainer brief and monthly review.',
    },
    {
      id: 'contact-5',
      tenantId: NORF,
      customerId: 'cust-atlas',
      firstName: 'Tomas',
      lastName: 'Silva',
      email: 'tomas.silva@atlasmfg.example',
      phone: '+351 21 555 0144',
      company: 'Atlas Manufacturing',
      title: 'Plant operations lead',
      ownerName: 'Carlos Mendez',
      status: 'active',
      lifetimeValue: 88000,
      lastActivityAt: '2026-12-12',
    },
  ]

  const contacts: Contact[] = [
    ...seedContacts.map((c) => ({
      ...c,
      tenantId: NORF,
      customerId: customerByCompany[c.company],
    })),
    ...extraContacts,
  ]

  const activities: CrmActivity[] = [
    {
      id: 'act-1',
      tenantId: NORF,
      customerId: 'cust-brightpath',
      contactId: 'contact-1',
      type: 'meeting',
      subject: 'Renewal workshop',
      body: 'Walked through usage and Q1 renewal options with ops and finance.',
      actorName: 'Elena Rossi',
      at: '2026-10-19T10:00:00.000Z',
    },
    {
      id: 'act-2',
      tenantId: NORF,
      customerId: 'cust-fjordtech',
      contactId: 'contact-2',
      type: 'email',
      subject: 'Follow-up on expand',
      body: 'No reply. Marked as needing attention.',
      actorName: 'Amara Diallo',
      at: '2026-08-01T15:00:00.000Z',
    },
    {
      id: 'act-3',
      tenantId: NORF,
      customerId: 'cust-northline',
      contactId: 'contact-4',
      type: 'meeting',
      subject: 'Retainer review',
      body: 'Aligned Q1 campaign calendar and remaining hours.',
      actorName: 'Amara Diallo',
      at: '2026-12-18T14:00:00.000Z',
    },
    {
      id: 'act-4',
      tenantId: NORF,
      customerId: 'cust-atlas',
      contactId: 'contact-5',
      type: 'call',
      subject: 'Porto site check-in',
      body: 'Pilot is on track. Distributor training scheduled for January.',
      actorName: 'Carlos Mendez',
      at: '2026-12-12T09:30:00.000Z',
    },
  ]

  const tickets: CrmTicket[] = [
    {
      id: 'tkt-1',
      tenantId: NORF,
      customerId: 'cust-fjordtech',
      customerName: 'FjordTech AS',
      contactId: 'contact-2',
      subject: 'SSO login failures',
      description: 'Users locked out after IdP cert rotate.',
      status: 'open',
      priority: 'high',
      ownerName: 'Elena Rossi',
      createdAt: '2026-10-12T08:00:00.000Z',
      updatedAt: '2026-10-12T08:00:00.000Z',
    },
    {
      id: 'tkt-2',
      tenantId: NORF,
      customerId: 'cust-brightpath',
      customerName: 'BrightPath Solutions',
      contactId: 'contact-1',
      subject: 'Invoice copy request',
      description: 'Need last quarter PDF for audit.',
      status: 'resolved',
      priority: 'low',
      ownerName: 'Elena Rossi',
      createdAt: '2026-09-02T08:00:00.000Z',
      updatedAt: '2026-09-04T11:00:00.000Z',
    },
    {
      id: 'tkt-3',
      tenantId: NORF,
      customerId: 'cust-northline',
      customerName: 'Northline Studio',
      contactId: 'contact-4',
      subject: 'Asset delivery delay',
      description: 'Final campaign files missed the Friday drop.',
      status: 'pending',
      priority: 'medium',
      ownerName: 'Amara Diallo',
      createdAt: '2026-12-19T08:00:00.000Z',
      updatedAt: '2026-12-20T11:00:00.000Z',
    },
    {
      id: 'tkt-4',
      tenantId: NORF,
      customerId: 'cust-atlas',
      customerName: 'Atlas Manufacturing',
      contactId: 'contact-5',
      subject: 'Spare parts list mismatch',
      description: 'Distributor portal shows last year’s SKU set.',
      status: 'open',
      priority: 'medium',
      ownerName: 'Carlos Mendez',
      createdAt: '2026-12-14T08:00:00.000Z',
      updatedAt: '2026-12-14T08:00:00.000Z',
    },
  ]

  return { customers, contacts, activities, tickets }
}

function readStore(): CrmStore {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) return seed()
    const parsed = JSON.parse(raw) as CrmStore
    return {
      ...parsed,
      customers: (parsed.customers ?? []).map(normalizeCustomer),
    }
  } catch {
    return seed()
  }
}

let store: CrmStore = readStore()
let seq = 0

function persist(): void {
  storageSet(STORAGE_KEY, JSON.stringify(store))
}

function nextId(prefix: string): string {
  seq += 1
  return `${prefix}-${Date.now()}-${seq}`
}

export const mockCrmRepository = {
  listCustomers(tenantId: string): Customer[] {
    return store.customers
      .filter((c) => c.tenantId === tenantId)
      .map(normalizeCustomer)
      .slice()
      .sort((a, b) => a.name.localeCompare(b.name))
  },

  getCustomer(tenantId: string, id: string): Customer | undefined {
    const customer = store.customers.find(
      (c) => c.tenantId === tenantId && c.id === id,
    )
    return customer ? normalizeCustomer(customer) : undefined
  },

  saveCustomer(customer: Customer): Customer {
    const next = normalizeCustomer(customer)
    const idx = store.customers.findIndex((c) => c.id === next.id)
    if (idx >= 0) store.customers[idx] = next
    else store.customers.push(next)
    persist()
    return next
  },

  listContacts(tenantId: string): Contact[] {
    return store.contacts.filter((c) => (c.tenantId ?? NORF) === tenantId)
  },

  getContact(tenantId: string, id: string): Contact | undefined {
    return store.contacts.find(
      (c) => (c.tenantId ?? NORF) === tenantId && c.id === id,
    )
  },

  saveContact(contact: Contact): Contact {
    const idx = store.contacts.findIndex((c) => c.id === contact.id)
    if (idx >= 0) store.contacts[idx] = contact
    else store.contacts.push(contact)
    persist()
    return contact
  },

  listActivities(tenantId: string, customerId?: string): CrmActivity[] {
    return store.activities
      .filter(
        (a) =>
          a.tenantId === tenantId &&
          (!customerId || a.customerId === customerId),
      )
      .slice()
      .sort((a, b) => b.at.localeCompare(a.at))
  },

  saveActivity(activity: CrmActivity): CrmActivity {
    store.activities.unshift(activity)
    persist()
    return activity
  },

  listTickets(tenantId: string, customerId?: string): CrmTicket[] {
    return store.tickets
      .filter(
        (t) =>
          t.tenantId === tenantId &&
          (!customerId || t.customerId === customerId),
      )
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  getTicket(tenantId: string, id: string): CrmTicket | undefined {
    return store.tickets.find((t) => t.tenantId === tenantId && t.id === id)
  },

  saveTicket(ticket: CrmTicket): CrmTicket {
    const idx = store.tickets.findIndex((t) => t.id === ticket.id)
    if (idx >= 0) store.tickets[idx] = ticket
    else store.tickets.unshift(ticket)
    persist()
    return ticket
  },

  createCustomerId: () => nextId('cust'),
  createContactId: () => nextId('contact'),
  createActivityId: () => nextId('act'),
  createTicketId: () => nextId('tkt'),
}

export function __resetCrmStoreForTests(): void {
  store = seed()
  persist()
}
