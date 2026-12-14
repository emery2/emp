import { useCallback, useSyncExternalStore } from 'react'
import {
  getNotificationsSnapshot,
  mockNotificationRepository,
  subscribeNotifications,
} from '@/shared/repositories/notification-repository'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'

export function useNotifications() {
  const { user } = useAuth()
  const { tenant } = useTenant()
  const snapshot = useSyncExternalStore(
    subscribeNotifications,
    getNotificationsSnapshot,
    getNotificationsSnapshot,
  )

  const items =
    user && tenant
      ? snapshot.filter(
          (n) => n.tenantId === tenant.id && n.userId === user.id,
        )
      : []

  const unreadCount = items.filter((n) => !n.read).length

  const markRead = useCallback(
    (id: string) => {
      if (!user || !tenant) return
      mockNotificationRepository.markRead(tenant.id, user.id, id)
    },
    [user, tenant],
  )

  const markAllRead = useCallback(() => {
    if (!user || !tenant) return
    mockNotificationRepository.markAllRead(tenant.id, user.id)
  }, [user, tenant])

  return { items, unreadCount, markRead, markAllRead }
}
