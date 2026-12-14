import { beforeEach, describe, expect, it } from 'vitest'
import { findUserByEmail, findUserById } from '@/mocks/users'
import { __resetProvisionedUsersForTests } from '@/mocks/provisioned-users'
import { mockEntitlementsRepository } from '@/shared/repositories/entitlements-repository'
import { __resetTenantsForTests, mockTenantRepository } from '@/shared/repositories/tenant-repository'
import { provisionTenant } from '@/shared/repositories/tenant-provisioning'
import { can } from '@/shared/policy/can'
import { __resetEntitlementsForTests } from '@/shared/repositories/entitlements-repository'
import { __resetFeatureConfigForTests } from '@/shared/repositories/feature-config-repository'

describe('company registration / tenant provisioning', () => {
  beforeEach(() => {
    __resetTenantsForTests()
    __resetProvisionedUsersForTests()
    __resetEntitlementsForTests()
    __resetFeatureConfigForTests()
  })

  it('only Super Admin may provision', () => {
    const employee = findUserById('user-employee')!
    expect(
      can(employee, 'provision', 'tenant', {
        tenantId: employee.organizationId,
      }),
    ).toBe(false)
    const superAdmin = findUserById('user-super')!
    expect(
      can(superAdmin, 'provision', 'tenant', {
        tenantId: 'platform',
      }),
    ).toBe(true)
  })

  it('creates tenant, entitlements, and first Org Admin', () => {
    const result = provisionTenant(
      {
        companyName: 'Beacon Foods',
        primaryColor: '#107E3E',
        adminFirstName: 'Sam',
        adminLastName: 'Rivera',
        adminEmail: 'admin@beacon.example',
      },
      'user-super',
    )

    expect(result.tenant.name).toBe('Beacon Foods')
    expect(mockTenantRepository.getById(result.tenant.id)).toBeTruthy()
    expect(
      mockEntitlementsRepository.listModules(result.tenant.id).length,
    ).toBeGreaterThan(0)
    expect(
      mockEntitlementsRepository.isFeatureEffectivelyEnabled(
        result.tenant.id,
        'hr.profile_self_service',
      ),
    ).toBe(true)

    const admin = findUserByEmail('admin@beacon.example')
    expect(admin?.roleIds).toContain('system_administrator')
    expect(admin?.id).toBe(result.organizationAdministrator.id)
    expect(result.welcomeMessage).toContain('admin@beacon.example')
  })

  it('rejects duplicate company names', () => {
    provisionTenant(
      {
        companyName: 'Duplicate Co',
        adminFirstName: 'A',
        adminLastName: 'B',
        adminEmail: 'a@dup.example',
      },
      'user-super',
    )
    expect(() =>
      provisionTenant(
        {
          companyName: 'Duplicate Co',
          adminFirstName: 'C',
          adminLastName: 'D',
          adminEmail: 'c@dup.example',
        },
        'user-super',
      ),
    ).toThrow(/already exists/)
  })
})
