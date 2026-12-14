import type { AppUser } from '@/types/access'
import { storageGet, storageSet } from '@/shared/repositories/storage'

const STORAGE_KEY = 'emp-provisioned-users-v1'

function read(): AppUser[] {
  try {
    const raw = storageGet(STORAGE_KEY)
    if (!raw) return []
    return JSON.parse(raw) as AppUser[]
  } catch {
    return []
  }
}

let provisioned: AppUser[] = read()

function persist(): void {
  storageSet(STORAGE_KEY, JSON.stringify(provisioned))
}

export function listProvisionedUsers(): AppUser[] {
  return [...provisioned]
}

export function addProvisionedUser(user: AppUser): AppUser {
  if (
    provisioned.some(
      (u) =>
        u.id === user.id ||
        u.email.toLowerCase() === user.email.toLowerCase(),
    )
  ) {
    throw new Error('User already exists')
  }
  provisioned = [...provisioned, user]
  persist()
  return user
}

export function __resetProvisionedUsersForTests(): void {
  provisioned = []
  persist()
}
