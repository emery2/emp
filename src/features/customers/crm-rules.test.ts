import { beforeEach, describe, expect, it } from 'vitest'
import {
  createCustomer,
  createTicket,
  fetchCustomers,
  fetchRetentionQueue,
  fetchTickets,
  logActivity,
} from '@/api/crm'
import { findUserById } from '@/mocks/users'
import { retentionBucket } from '@/features/customers/crm-rules'
import { __resetCrmStoreForTests } from '@/shared/repositories/crm-repository'
import type { Customer } from '@/types'

const TENANT = 'tenant-norf'

describe('CRM accounts', () => {
  beforeEach(() => {
    __resetCrmStoreForTests()
  })

  it('lists seeded customers only for the tenant', async () => {
    const rows = await fetchCustomers(TENANT)
    expect(rows.length).toBe(5)
    expect(rows.map((c) => c.accountType).sort()).toEqual(
      ['agency', 'corporate', 'corporate', 'industrial', 'technology'].sort(),
    )
    expect(await fetchCustomers('tenant-other')).toEqual([])
  })

  it('retention queue includes at-risk, churned, and stale activity', async () => {
    const queue = await fetchRetentionQueue(TENANT)
    const names = queue.map((c) => c.name)
    expect(names).toContain('FjordTech AS')
    expect(names).toContain('Cedar Health')
    expect(names).not.toContain('BrightPath Solutions')
    expect(names).not.toContain('Northline Studio')
    expect(names).not.toContain('Atlas Manufacturing')
  })

  it('logs activity and opens a linked ticket', async () => {
    const sales = findUserById('user-sales')!
    const activity = await logActivity(TENANT, sales, {
      customerId: 'cust-brightpath',
      type: 'call',
      subject: 'Check-in',
      body: 'All good',
    })
    expect(activity.customerId).toBe('cust-brightpath')

    const ticket = await createTicket(TENANT, sales, {
      customerId: 'cust-brightpath',
      subject: 'Need export',
      description: 'CSV of users',
      priority: 'medium',
    })
    const tickets = await fetchTickets(TENANT, 'cust-brightpath')
    expect(tickets.some((t) => t.id === ticket.id)).toBe(true)
  })

  it('create customer stays on the active tenant', async () => {
    const sales = findUserById('user-sales')!
    const created = await createCustomer(TENANT, sales, {
      name: 'New Co',
      email: 'a@new.example',
      phone: '',
    })
    expect(created.tenantId).toBe(TENANT)
    expect((await fetchCustomers(TENANT)).some((c) => c.id === created.id)).toBe(
      true,
    )
    expect(await fetchCustomers('tenant-other')).toEqual([])
  })

  it('quiet accounts fall into at_risk even if status is active', () => {
    const stale: Customer = {
      id: 'x',
      tenantId: TENANT,
      name: 'Quiet',
      email: '',
      phone: '',
      ownerName: '',
      status: 'active',
      accountType: 'other',
      lifetimeValue: 0,
      healthScore: 70,
      renewalDate: '2028-01-01',
      lastActivityAt: '2026-01-01',
      createdAt: '',
    }
    expect(retentionBucket(stale, new Date('2026-12-30'))).toBe('at_risk')
  })

  it('create customer stores account type on the active tenant', async () => {
    const sales = findUserById('user-sales')!
    const created = await createCustomer(TENANT, sales, {
      name: 'Harbor Plant',
      email: 'ops@harbor.example',
      phone: '',
      accountType: 'industrial',
    })
    expect(created.accountType).toBe('industrial')
    expect(created.tenantId).toBe(TENANT)
  })
})
