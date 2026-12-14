import { beforeEach, describe, expect, it } from 'vitest'
import {
  __resetNotificationsForTests,
  mockNotificationRepository,
} from '@/shared/repositories/notification-repository'

const TENANT = 'tenant-norf'

describe('notification repository', () => {
  beforeEach(() => {
    __resetNotificationsForTests()
  })

  it('pushes and lists per user', () => {
    mockNotificationRepository.push({
      tenantId: TENANT,
      userId: 'user-employee',
      title: 'New evaluation',
      body: 'Submit now',
      href: '/evaluations/1',
    })
    mockNotificationRepository.push({
      tenantId: TENANT,
      userId: 'user-hr',
      title: 'Other',
      body: 'x',
    })
    expect(
      mockNotificationRepository.listForUser(TENANT, 'user-employee'),
    ).toHaveLength(1)
    expect(
      mockNotificationRepository.listForUser(TENANT, 'user-hr'),
    ).toHaveLength(1)
  })

  it('consumePendingPopups clears flag once', () => {
    mockNotificationRepository.push({
      tenantId: TENANT,
      userId: 'user-employee',
      title: 'Ping',
      body: 'Hello',
    })
    const first = mockNotificationRepository.consumePendingPopups(
      TENANT,
      'user-employee',
    )
    expect(first).toHaveLength(1)
    expect(
      mockNotificationRepository.consumePendingPopups(TENANT, 'user-employee'),
    ).toHaveLength(0)
  })
})
