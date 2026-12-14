import { useQuery } from '@tanstack/react-query'
import {
  Bell,
  Building2,
  CalendarDays,
  ChevronRight,
  LogOut,
  Menu,
  Search,
  UserRound,
  Users,
} from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { hasPermission, resolvePermissions } from '@/access/evaluate'
import { ROLE_DEFINITIONS, type RoleId } from '@/access/roles'
import { crumbsForPath } from '@/app/layouts/nav-config'
import { fetchIntegrations, integrationKeys } from '@/api/integrations'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/hooks/useAuth'
import { useNotifications } from '@/hooks/useNotifications'
import { useShell } from '@/hooks/useShell'
import { useTenant } from '@/hooks/useTenant'
import { getDepartmentName } from '@/mocks/organization'

function relativeTime(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diff / 60_000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.round(hours / 24)
  return days === 1 ? 'Yesterday' : `${days}d ago`
}

export function ShellBar() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const { user, logout, demoAccounts, switchDemoUser } = useAuth()
  const { setMobileOpen } = useShell()
  const { tenant, tenants, setTenantId } = useTenant()
  const { items: notifications, unreadCount, markRead, markAllRead } =
    useNotifications()
  const canViewSettings = hasPermission(user, 'settings.view')
  const integrationsQuery = useQuery({
    queryKey: integrationKeys.snapshot,
    queryFn: fetchIntegrations,
    enabled: Boolean(user) && canViewSettings,
    staleTime: 30_000,
  })

  if (!user) return null

  const initials = `${user.firstName[0]}${user.lastName[0]}`
  const roleId = user.roleIds[0] as RoleId
  const roleLabel = ROLE_DEFINITIONS[roleId]?.label ?? user.roleIds[0]
  const crumbs = crumbsForPath(pathname)
  const gmail = integrationsQuery.data?.connectors.find((c) => c.id === 'gmail')
  const gmailConnected = gmail?.status === 'connected'

  return (
    <header className="flex h-shell items-center gap-3 border-b border-divider bg-surface px-3 md:px-4">
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden"
        onClick={() => setMobileOpen(true)}
        aria-label="Open navigation"
      >
        <Menu className="h-4 w-4" strokeWidth={1.5} />
      </Button>
      <div className="min-w-0">
        <p className="truncate text-xs text-text-muted">{tenant.name}</p>
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-sm">
          {crumbs.map((crumb, index) => (
            <span key={`${crumb.label}-${index}`} className="flex items-center gap-1">
              {index > 0 ? (
                <ChevronRight className="h-3.5 w-3.5 text-text-muted" strokeWidth={1.5} />
              ) : null}
              {crumb.href ? (
                <Link to={crumb.href} className="text-text-secondary hover:text-primary">
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-medium text-text-primary">{crumb.label}</span>
              )}
            </span>
          ))}
        </nav>
      </div>
      <div className="mx-auto hidden w-full max-w-md md:block">
        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted"
            strokeWidth={1.5}
            aria-hidden
          />
          <Input
            placeholder="Search people, leave, work…"
            className="pl-9"
            aria-label="Global search"
          />
        </div>
      </div>
      <div className="ml-auto flex items-center gap-1">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2" aria-label="Switch organization">
              <Building2 className="h-4 w-4" strokeWidth={1.5} />
              <span className="hidden max-w-[8rem] truncate md:inline">
                {tenant.name}
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Organization</DropdownMenuLabel>
            <DropdownMenuSeparator />
            {tenants.map((item) => (
              <DropdownMenuItem
                key={item.id}
                onClick={() => setTenantId(item.id)}
              >
                {item.name}
                {item.id === tenant.id ? ' · current' : ''}
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              className="relative"
              aria-label={
                unreadCount
                  ? `Notifications (${unreadCount} unread)`
                  : 'Notifications'
              }
            >
              <Bell className="h-4 w-4" strokeWidth={1.5} />
              {unreadCount > 0 ? (
                <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-danger" />
              ) : null}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-80">
            <div className="flex items-center justify-between px-2 py-1.5">
              <DropdownMenuLabel className="p-0">Notifications</DropdownMenuLabel>
              {unreadCount > 0 ? (
                <button
                  type="button"
                  className="text-[11px] text-primary hover:underline"
                  onClick={() => markAllRead()}
                >
                  Mark all read
                </button>
              ) : null}
            </div>
            <DropdownMenuSeparator />
            {notifications.length === 0 ? (
              <div className="px-2 py-3 text-sm text-text-muted">
                No notifications yet.
              </div>
            ) : (
              notifications.slice(0, 12).map((item) => (
                <DropdownMenuItem
                  key={item.id}
                  className="flex flex-col items-start gap-0.5"
                  onClick={() => {
                    markRead(item.id)
                    if (item.href) navigate(item.href)
                  }}
                >
                  <span
                    className={
                      item.read
                        ? 'text-sm text-text-secondary'
                        : 'text-sm font-medium text-text-primary'
                    }
                  >
                    {item.title}
                  </span>
                  <span className="text-xs text-text-muted line-clamp-2">
                    {item.body}
                  </span>
                  <span className="text-[11px] text-text-muted">
                    {relativeTime(item.createdAt)}
                  </span>
                </DropdownMenuItem>
              ))
            )}
            {canViewSettings ? (
              <>
                <DropdownMenuSeparator />
                <div className="px-2 py-1.5 text-[11px] leading-4 text-text-muted">
                  {gmailConnected
                    ? `Also delivered via Gmail (${gmail?.accountLabel}).`
                    : 'Connect Gmail in Settings → Integrations to email these alerts.'}
                </div>
                <DropdownMenuItem onClick={() => navigate('/settings/integrations')}>
                  Email integrations
                </DropdownMenuItem>
              </>
            ) : null}
          </DropdownMenuContent>
        </DropdownMenu>
        <Button variant="ghost" size="icon" asChild aria-label="Open calendar">
          <Link to="/calendar">
            <CalendarDays className="h-4 w-4" strokeWidth={1.5} />
          </Link>
        </Button>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="sm" className="gap-2">
              <Avatar className="h-7 w-7">
                <AvatarFallback>{initials}</AvatarFallback>
              </Avatar>
              <span className="hidden text-left md:block">
                <span className="block text-sm font-medium leading-none">
                  {user.firstName} {user.lastName}
                </span>
                <span className="text-xs text-text-muted">{roleLabel}</span>
              </span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="end"
            className="flex max-h-[min(28rem,75vh)] w-72 flex-col overflow-hidden p-0"
          >
            <div className="shrink-0 p-1">
              <DropdownMenuLabel>
                {getDepartmentName(user.departmentId)}
              </DropdownMenuLabel>
              <DropdownMenuItem onClick={() => navigate('/profile')}>
                <UserRound className="mr-2 h-4 w-4" strokeWidth={1.5} />
                Profile
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuLabel>
                <span className="mr-2 rounded-sm bg-warning/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-warning">
                  Dev
                </span>
                Switch demo user
              </DropdownMenuLabel>
            </div>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
              {demoAccounts.map((account) => (
                <DropdownMenuItem
                  key={account.id}
                  className="items-start py-2"
                  onClick={() =>
                    void switchDemoUser(account.id).then(() => navigate('/app'))
                  }
                >
                  <Users
                    className="mr-2 mt-0.5 h-4 w-4 shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="flex min-w-0 flex-col">
                    <span className="font-semibold leading-5">{account.title}</span>
                    <span className="text-xs text-text-muted">
                      {account.firstName} {account.lastName}
                    </span>
                  </span>
                </DropdownMenuItem>
              ))}
            </div>
            <div className="shrink-0 border-t border-divider p-1">
              <DropdownMenuItem
                onClick={() => {
                  logout()
                  navigate('/login')
                }}
              >
                <LogOut className="mr-2 h-4 w-4" strokeWidth={1.5} />
                Sign out
              </DropdownMenuItem>
              <div className="px-2 py-1.5 text-[11px] text-text-muted">
                Permissions: {resolvePermissions(user).size}
              </div>
            </div>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
