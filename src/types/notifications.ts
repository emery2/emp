export interface AppNotification {
  id: string
  tenantId: string
  /** Recipient user id. */
  userId: string
  title: string
  body: string
  href?: string
  read: boolean
  createdAt: string
  /** When true, show a toast popup the next time this user is active. */
  pendingPopup: boolean
}
