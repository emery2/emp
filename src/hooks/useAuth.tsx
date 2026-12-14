import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'
import {
  clearSession,
  listDemoAccounts,
  mockLogin,
  mockSwitchUser,
  readSessionUser,
  writeSessionUser,
} from '@/mocks/auth'
import { flushNotificationPopups } from '@/shared/notifications/notify'
import type { AppUser } from '@/types/access'

interface AuthContextValue {
  user: AppUser | null
  isAuthenticated: boolean
  login: (email: string, password: string) => Promise<void>
  switchDemoUser: (userId: string) => Promise<void>
  logout: () => void
  demoAccounts: AppUser[]
  /** Force demo account list refresh after provisioning. */
  refreshDemoAccounts: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AppUser | null>(() => readSessionUser())
  const [accountsTick, setAccountsTick] = useState(0)

  const flushForUser = useCallback((userId: string) => {
    const tenantId =
      localStorage.getItem('emp-tenant') ?? 'tenant-norf'
    // Defer so Toaster is mounted after auth paint.
    queueMicrotask(() => flushNotificationPopups(tenantId, userId))
  }, [])

  const login = useCallback(
    async (email: string, password: string) => {
      const next = await mockLogin(email, password)
      writeSessionUser(next)
      setUser(next)
      flushForUser(next.id)
    },
    [flushForUser],
  )

  const switchDemoUser = useCallback(
    async (userId: string) => {
      const next = await mockSwitchUser(userId)
      writeSessionUser(next)
      setUser(next)
      flushForUser(next.id)
    },
    [flushForUser],
  )

  const logout = useCallback(() => {
    clearSession()
    setUser(null)
  }, [])

  const refreshDemoAccounts = useCallback(() => {
    setAccountsTick((n) => n + 1)
  }, [])

  // Session restore / refresh: surface any queued notification pop-ups.
  useEffect(() => {
    if (!user) return
    flushForUser(user.id)
  }, [user?.id, flushForUser])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      login,
      switchDemoUser,
      logout,
      demoAccounts: listDemoAccounts(),
      refreshDemoAccounts,
    }),
    [user, login, switchDemoUser, logout, accountsTick, refreshDemoAccounts],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
