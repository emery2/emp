import type { AppUser } from '@/types/access'
import type { Tenant } from '@/types'
import { MODULE_IDS } from '@/access/modules'
import { featuresForService } from '@/modules/feature-manifests'
import type { FeatureKey } from '@/modules/feature-keys'
import { addProvisionedUser } from '@/mocks/provisioned-users'
import { mockEntitlementsRepository } from '@/shared/repositories/entitlements-repository'
import { mockFeatureConfigRepository } from '@/shared/repositories/feature-config-repository'
import { mockTenantRepository } from '@/shared/repositories/tenant-repository'

export interface ProvisionTenantInput {
  companyName: string
  primaryColor?: string
  adminFirstName: string
  adminLastName: string
  adminEmail: string
}

export interface ProvisionTenantResult {
  tenant: Tenant
  organizationAdministrator: AppUser
  /** Mock stand-in for production welcome email. */
  welcomeMessage: string
}

function defaultFeatureKeys(): FeatureKey[] {
  const set = new Set<FeatureKey>()
  for (const moduleId of MODULE_IDS) {
    for (const manifest of featuresForService(moduleId)) {
      if (manifest.defaultEnabled) set.add(manifest.key)
    }
  }
  return [...set]
}

/**
 * Super Admin (or future sign-up API) company onboarding.
 * Creates tenant, default entitlements/config, and the first Org Admin.
 */
export function provisionTenant(
  input: ProvisionTenantInput,
  actorUserId: string,
): ProvisionTenantResult {
  const tenant = mockTenantRepository.create({
    name: input.companyName,
    primaryColor: input.primaryColor,
  })

  mockEntitlementsRepository.setModules(
    tenant.id,
    [...MODULE_IDS],
    actorUserId,
  )
  mockEntitlementsRepository.setFeatures(
    tenant.id,
    defaultFeatureKeys(),
    actorUserId,
  )

  // Seed feature config versions for the new tenant
  for (const key of defaultFeatureKeys()) {
    mockFeatureConfigRepository.getCurrentConfig(tenant.id, key)
  }

  const email = input.adminEmail.trim().toLowerCase()
  if (!email.includes('@')) throw new Error('Admin email is invalid')

  const organizationId = `org-${tenant.id.replace(/^tenant-/, '')}`
  const admin: AppUser = {
    id: `user-admin-${tenant.id}`,
    email,
    firstName: input.adminFirstName.trim() || 'Org',
    lastName: input.adminLastName.trim() || 'Administrator',
    title: 'Organization Administrator',
    organizationId,
    departmentId: 'dept-exec',
    roleIds: ['system_administrator'],
    isActive: true,
  }

  addProvisionedUser(admin)

  return {
    tenant,
    organizationAdministrator: admin,
    welcomeMessage: `Welcome to EMP. Sign in as ${admin.email} (demo password: password) to configure ${tenant.name}.`,
  }
}
