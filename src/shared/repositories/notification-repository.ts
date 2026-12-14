import type { AppNotification } from '@/types/notifications'
import { storageGet, storageSet } from '@/shared/repositories/storage'

const STORAGE_KEY = 'emp-notifications-v1'

function readStore(): AppNotification[] {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as AppNotification[]
  } catch {
    return []
  }
}

let items: AppNotification[] = readStore()
let seq = 0
const listeners = new Set<() => void>()

function persist(): void {
  storageSet(STORAGE_KEY, JSON.stringify(items))
  for (const listener of listeners) listener()
}

export function subscribeNotifications(listener: () => void): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

export function getNotificationsSnapshot(): AppNotification[] {
  return items
}

export function createNotificationId(): string {
  seq += 1
  return `notif-${Date.now()}-${seq}`
}

export interface NotificationRepository {
  listForUser(tenantId: string, userId: string): AppNotification[]
  push(input: {
    tenantId: string
    userId: string
    title: string
    body: string
    href?: string
    /** Queue a toast when this user is (or becomes) active. Default true. */
    popup?: boolean
  }): AppNotification
  markRead(tenantId: string, userId: string, id: string): void
  markAllRead(tenantId: string, userId: string): void
  /** Consume pending popups for the active user (returns them, clears flag). */
  consumePendingPopups(
    tenantId: string,
    userId: string,
  ): AppNotification[]
}

export const mockNotificationRepository: NotificationRepository = {
  listForUser(tenantId, userId) {
    return items
      .filter((n) => n.tenantId === tenantId && n.userId === userId)
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  },

  push(input) {
    const notification: AppNotification = {
      id: createNotificationId(),
      tenantId: input.tenantId,
      userId: input.userId,
      title: input.title,
      body: input.body,
      href: input.href,
      read: false,
      createdAt: new Date().toISOString(),
      pendingPopup: input.popup !== false,
    }
    items = [notification, ...items].slice(0, 200)
    persist()
    return notification
  },

  markRead(tenantId, userId, id) {
    items = items.map((n) =>
      n.tenantId === tenantId && n.userId === userId && n.id === id
        ? { ...n, read: true, pendingPopup: false }
        : n,
    )
    persist()
  },

  markAllRead(tenantId, userId) {
    items = items.map((n) =>
      n.tenantId === tenantId && n.userId === userId
        ? { ...n, read: true, pendingPopup: false }
        : n,
    )
    persist()
  },

  consumePendingPopups(tenantId, userId) {
    const pending = items.filter(
      (n) =>
        n.tenantId === tenantId &&
        n.userId === userId &&
        n.pendingPopup &&
        !n.read,
    )
    if (!pending.length) return []
    const ids = new Set(pending.map((n) => n.id))
    items = items.map((n) =>
      ids.has(n.id) ? { ...n, pendingPopup: false } : n,
    )
    persist()
    return pending
  },
}

export function __resetNotificationsForTests(): void {
  items = []
  persist()
}
