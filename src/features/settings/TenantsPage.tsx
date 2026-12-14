import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { useState } from 'react'
import { fetchTenants, provisionCompany, tenantKeys } from '@/api/tenants'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'
import { can } from '@/shared/policy/can'
import { ACCESS_CONTROL_DISCLAIMER } from '@/types/access'

export function TenantsPage() {
  const { user, refreshDemoAccounts } = useAuth()
  const { setTenantId } = useTenant()
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: tenantKeys.list,
    queryFn: fetchTenants,
  })

  const [companyName, setCompanyName] = useState('')
  const [primaryColor, setPrimaryColor] = useState('#0070F2')
  const [adminFirstName, setAdminFirstName] = useState('')
  const [adminLastName, setAdminLastName] = useState('')
  const [adminEmail, setAdminEmail] = useState('')

  const mayProvision = can(user, 'provision', 'tenant', {
    tenantId: user?.organizationId ?? 'platform',
  })

  const mutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return provisionCompany(user, {
        companyName,
        primaryColor,
        adminFirstName,
        adminLastName,
        adminEmail,
      })
    },
    onSuccess: (result) => {
      void queryClient.invalidateQueries({ queryKey: tenantKeys.all })
      refreshDemoAccounts()
      setCompanyName('')
      setAdminFirstName('')
      setAdminLastName('')
      setAdminEmail('')
      setTenantId(result.tenant.id)
      toast.success(result.welcomeMessage)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  if (query.isLoading) return <Skeleton className="h-64 w-full max-w-2xl" />
  if (query.isError) {
    return (
      <QueryError
        message={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => void query.refetch()}
      />
    )
  }

  return (
    <div className="max-w-2xl space-y-6">
      <PageHeader
        title="Tenants"
        description="Platform owner: register a company. Creates the tenant, default entitlements, and the first Organization Administrator. Employees and Org Admins cannot create companies."
      />

      <section className="space-y-2">
        <h2 className="text-sm font-semibold">Existing companies</h2>
        <ul className="space-y-2">
          {(query.data ?? []).map((tenant) => (
            <li
              key={tenant.id}
              className="flex items-center justify-between gap-3 bg-surface px-3 py-2"
            >
              <div>
                <p className="text-sm font-medium">{tenant.name}</p>
                <p className="text-xs text-text-muted">{tenant.id}</p>
              </div>
              <span
                className="h-4 w-4 shrink-0 rounded-sm"
                style={{ backgroundColor: tenant.primaryColor }}
                aria-hidden
              />
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3 bg-surface p-4">
        <h2 className="text-sm font-semibold">Register company</h2>
        {!mayProvision ? (
          <p className="text-sm text-text-secondary">
            You do not have permission to provision tenants. Sign in as Super
            Administrator (`super@emp.example`).
          </p>
        ) : (
          <>
            <label className="block space-y-1">
              <span className="text-overline uppercase text-text-muted">
                Company name
              </span>
              <Input
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Acme Manufacturing"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-overline uppercase text-text-muted">
                Brand color
              </span>
              <Input
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-10 w-24 p-1"
              />
            </label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="block space-y-1">
                <span className="text-overline uppercase text-text-muted">
                  Admin first name
                </span>
                <Input
                  value={adminFirstName}
                  onChange={(e) => setAdminFirstName(e.target.value)}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-overline uppercase text-text-muted">
                  Admin last name
                </span>
                <Input
                  value={adminLastName}
                  onChange={(e) => setAdminLastName(e.target.value)}
                />
              </label>
            </div>
            <label className="block space-y-1">
              <span className="text-overline uppercase text-text-muted">
                Admin email
              </span>
              <Input
                type="email"
                value={adminEmail}
                onChange={(e) => setAdminEmail(e.target.value)}
                placeholder="admin@acme.example"
              />
            </label>
            <Button
              disabled={
                mutation.isPending ||
                companyName.trim().length < 2 ||
                !adminEmail.includes('@')
              }
              onClick={() => {
                if (
                  window.confirm(
                    'Provision this company and create the Organization Administrator?',
                  )
                ) {
                  mutation.mutate()
                }
              }}
            >
              Provision company
            </Button>
          </>
        )}
      </section>

      <p className="text-[11px] text-text-muted">
        Production will use a sign-up API (tenant, roles, admin, storage,
        welcome email). This screen is the Super Admin mock of that flow.{' '}
        {ACCESS_CONTROL_DISCLAIMER}
      </p>
    </div>
  )
}
