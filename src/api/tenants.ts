import { delay } from '@/mocks/delay'
import type { AppUser } from '@/types/access'
import type { Tenant } from '@/types'
import { can } from '@/shared/policy/can'
import { mockTenantRepository } from '@/shared/repositories/tenant-repository'
import {
  provisionTenant,
  type ProvisionTenantInput,
  type ProvisionTenantResult,
} from '@/shared/repositories/tenant-provisioning'

export const tenantKeys = {
  all: ['tenants'] as const,
  list: ['tenants', 'list'] as const,
}

export async function fetchTenants(): Promise<Tenant[]> {
  await delay(60)
  return mockTenantRepository.list()
}

export async function provisionCompany(
  actor: AppUser,
  input: ProvisionTenantInput,
): Promise<ProvisionTenantResult> {
  await delay(250)
  if (
    !can(actor, 'provision', 'tenant', {
      tenantId: actor.organizationId,
    })
  ) {
    throw new Error(
      'Only the platform Super Administrator can register a company',
    )
  }
  return provisionTenant(input, actor.id)
}
