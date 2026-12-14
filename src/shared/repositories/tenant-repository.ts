import type { Tenant } from '@/types'
import { storageGet, storageSet } from '@/shared/repositories/storage'

const STORAGE_TENANTS = 'emp-tenants-v1'

const SEED: Tenant[] = [
  {
    id: 'tenant-norf',
    name: 'NORF Industries',
    primaryColor: '#0070F2',
  },
  {
    id: 'tenant-apex',
    name: 'Apex Logistics',
    primaryColor: '#107E3E',
  },
]

function readTenants(): Tenant[] {
  try {
    const raw = storageGet(STORAGE_TENANTS)
    if (!raw) return [...SEED]
    const parsed = JSON.parse(raw) as Tenant[]
    if (!Array.isArray(parsed) || parsed.length === 0) return [...SEED]
    return parsed
  } catch {
    return [...SEED]
  }
}

let tenantsStore: Tenant[] = readTenants()
/** Stable snapshot for useSyncExternalStore — must keep referential equality when unchanged. */
let tenantsSnapshot: Tenant[] = tenantsStore
const listeners = new Set<() => void>()

function persist(): void {
  tenantsSnapshot = tenantsStore
  storageSet(STORAGE_TENANTS, JSON.stringify(tenantsStore))
  for (const listener of listeners) listener()
}

export function subscribeTenants(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Cached list reference for React external store subscriptions. */
export function getTenantsSnapshot(): Tenant[] {
  return tenantsSnapshot
}

export interface TenantRepository {
  list(): Tenant[]
  getById(id: string): Tenant | undefined
  create(input: {
    name: string
    primaryColor?: string
  }): Tenant
}

export const mockTenantRepository: TenantRepository = {
  list() {
    return tenantsSnapshot
  },

  getById(id) {
    return tenantsStore.find((t) => t.id === id)
  },

  create(input) {
    const name = input.name.trim()
    if (name.length < 2) throw new Error('Company name is required')
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 32)
    const id = `tenant-${slug || Date.now()}`
    if (tenantsStore.some((t) => t.id === id || t.name.toLowerCase() === name.toLowerCase())) {
      throw new Error('A company with this name already exists')
    }
    const tenant: Tenant = {
      id,
      name,
      primaryColor: input.primaryColor?.trim() || '#0070F2',
    }
    tenantsStore = [...tenantsStore, tenant]
    persist()
    return tenant
  },
}

export function __resetTenantsForTests(): void {
  tenantsStore = [...SEED]
  persist()
}

// Ensure snapshot is initialized after read
tenantsSnapshot = tenantsStore
