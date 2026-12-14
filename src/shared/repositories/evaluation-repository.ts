import type {
  EvaluationRelease,
  EvaluationResponse,
} from '@/types/evaluation'
import { storageGet, storageSet } from '@/shared/repositories/storage'

const STORAGE_RELEASES = 'emp-evaluation-releases-v1'
const STORAGE_RESPONSES = 'emp-evaluation-responses-v1'

function readStore<T>(key: string, fallback: T): T {
  try {
    const raw = storageGet(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeStore(key: string, value: unknown): void {
  storageSet(key, JSON.stringify(value))
}

let releases: EvaluationRelease[] = readStore(STORAGE_RELEASES, [])
let responses: EvaluationResponse[] = readStore(STORAGE_RESPONSES, [])
let seq = 0

function persist(): void {
  writeStore(STORAGE_RELEASES, releases)
  writeStore(STORAGE_RESPONSES, responses)
}

export function createEvaluationReleaseId(): string {
  seq += 1
  return `eval-rel-${Date.now()}-${seq}`
}

export function createEvaluationResponseId(): string {
  seq += 1
  return `eval-res-${Date.now()}-${seq}`
}

export interface EvaluationRepository {
  listReleases(tenantId: string): EvaluationRelease[]
  getRelease(tenantId: string, id: string): EvaluationRelease | undefined
  saveRelease(release: EvaluationRelease): EvaluationRelease
  listResponses(tenantId: string, releaseId?: string): EvaluationResponse[]
  getResponse(
    tenantId: string,
    releaseId: string,
    employeeUserId: string,
  ): EvaluationResponse | undefined
  saveResponse(response: EvaluationResponse): EvaluationResponse
}

export const mockEvaluationRepository: EvaluationRepository = {
  listReleases(tenantId) {
    return releases
      .filter((r) => r.tenantId === tenantId)
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  getRelease(tenantId, id) {
    return releases.find((r) => r.tenantId === tenantId && r.id === id)
  },

  saveRelease(release) {
    const idx = releases.findIndex((r) => r.id === release.id)
    if (idx >= 0) releases[idx] = release
    else releases.push(release)
    persist()
    return release
  },

  listResponses(tenantId, releaseId) {
    return responses
      .filter(
        (r) =>
          r.tenantId === tenantId &&
          (releaseId === undefined || r.releaseId === releaseId),
      )
      .slice()
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
  },

  getResponse(tenantId, releaseId, employeeUserId) {
    return responses.find(
      (r) =>
        r.tenantId === tenantId &&
        r.releaseId === releaseId &&
        r.employeeUserId === employeeUserId,
    )
  },

  saveResponse(response) {
    const idx = responses.findIndex((r) => r.id === response.id)
    if (idx >= 0) responses[idx] = response
    else responses.push(response)
    persist()
    return response
  },
}

export function __resetEvaluationStoreForTests(): void {
  releases = []
  responses = []
  persist()
}
