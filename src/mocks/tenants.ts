import type { Tenant } from '@/types'
import { mockTenantRepository } from '@/shared/repositories/tenant-repository'

/** Live tenant list (mutable via Super Admin provisioning). */
export function listTenants(): Tenant[] {
  return mockTenantRepository.list()
}
