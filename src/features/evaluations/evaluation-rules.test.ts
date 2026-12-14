import { beforeEach, describe, expect, it } from 'vitest'
import {
  assertCanClose,
  assertCanRespond,
  canReleaseEvaluation,
  canRespondToEvaluation,
  canViewEvaluationResponse,
  isReleaseOpen,
  resolveEvaluationReviewer,
  validateAnswers,
  validateQuestions,
} from '@/features/evaluations/evaluation-rules'
import { findUserById } from '@/mocks/users'
import { can } from '@/shared/policy/can'
import {
  __resetEntitlementsForTests,
  mockEntitlementsRepository,
} from '@/shared/repositories/entitlements-repository'
import {
  __resetEvaluationStoreForTests,
  createEvaluationReleaseId,
  createEvaluationResponseId,
  mockEvaluationRepository,
} from '@/shared/repositories/evaluation-repository'
import type {
  EvaluationRelease,
  EvaluationResponse,
} from '@/types/evaluation'
import { DEFAULT_EVALUATION_QUESTIONS } from '@/types/evaluation'

const TENANT = 'tenant-norf'

function openRelease(
  overrides: Partial<EvaluationRelease> = {},
): EvaluationRelease {
  const now = Date.now()
  return {
    id: createEvaluationReleaseId(),
    tenantId: TENANT,
    title: 'Weekly check-in',
    description: '',
    cadence: 'weekly',
    status: 'released',
    opensAt: new Date(now - 60_000).toISOString(),
    closesAt: new Date(now + 7 * 24 * 60 * 60_000).toISOString(),
    questions: DEFAULT_EVALUATION_QUESTIONS,
    createdByUserId: 'user-hr',
    createdByName: 'HR Officer',
    releasedAt: new Date(now - 60_000).toISOString(),
    createdAt: new Date(now - 60_000).toISOString(),
    updatedAt: new Date(now - 60_000).toISOString(),
    ...overrides,
  }
}

describe('evaluation rules', () => {
  beforeEach(() => {
    __resetEvaluationStoreForTests()
    __resetEntitlementsForTests()
  })

  it('HR can release; employee can respond', () => {
    const hr = findUserById('user-hr')!
    const employee = findUserById('user-employee')!
    expect(canReleaseEvaluation(hr)).toBe(true)
    expect(canRespondToEvaluation(employee)).toBe(true)
    expect(canReleaseEvaluation(employee)).toBe(false)
  })

  it('isReleaseOpen respects window and status', () => {
    const open = openRelease()
    expect(isReleaseOpen(open)).toBe(true)
    expect(isReleaseOpen({ ...open, status: 'closed' })).toBe(false)
    expect(
      isReleaseOpen({
        ...open,
        opensAt: new Date(Date.now() + 86_400_000).toISOString(),
      }),
    ).toBe(false)
  })

  it('blocks double submit', () => {
    const employee = findUserById('user-employee')!
    const release = openRelease()
    const reviewer = resolveEvaluationReviewer(employee)
    const existing: EvaluationResponse = {
      id: createEvaluationResponseId(),
      tenantId: TENANT,
      releaseId: release.id,
      employeeUserId: employee.id,
      employeeName: 'Sofia Alvarez',
      departmentId: employee.departmentId,
      status: 'submitted',
      answers: [],
      assignedReviewerId: reviewer.id,
      assignedReviewerName: reviewer.name,
      submittedAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    expect(() => assertCanRespond(employee, release, existing)).toThrow(
      /already submitted/i,
    )
  })

  it('validateAnswers enforces required rating/text', () => {
    expect(() =>
      validateAnswers(DEFAULT_EVALUATION_QUESTIONS, [
        { questionId: 'q-overall', ratingValue: 3 },
        { questionId: 'q-wins', textValue: 'Shipped F2' },
        { questionId: 'q-next', textValue: 'F4 questionnaires' },
      ]),
    ).not.toThrow()

    expect(() =>
      validateAnswers(DEFAULT_EVALUATION_QUESTIONS, [
        { questionId: 'q-overall', ratingValue: 9 },
      ]),
    ).toThrow(/between/i)
  })

  it('only released questionnaires can close', () => {
    const hr = findUserById('user-hr')!
    expect(() =>
      assertCanClose(hr, openRelease({ status: 'draft' })),
    ).toThrow(/released/i)
    expect(() => assertCanClose(hr, openRelease())).not.toThrow()
  })

  it('can() denies when feature off; allows respond when on', () => {
    const employee = findUserById('user-employee')!
    mockEntitlementsRepository.setFeatures(TENANT, ['hr.leave'], 'user-super')
    expect(
      can(employee, 'respond', 'evaluation', {
        tenantId: TENANT,
        moduleId: 'hr',
        featureKey: 'hr.evaluations',
      }),
    ).toBe(false)

    mockEntitlementsRepository.setFeatures(
      TENANT,
      ['hr.leave', 'hr.evaluations'],
      'user-super',
    )
    expect(
      can(employee, 'respond', 'evaluation', {
        tenantId: TENANT,
        moduleId: 'hr',
        featureKey: 'hr.evaluations',
      }),
    ).toBe(true)
  })

  it('tenant isolation on repository', () => {
    const release = openRelease({ tenantId: TENANT })
    mockEvaluationRepository.saveRelease(release)
    mockEvaluationRepository.saveRelease(
      openRelease({ tenantId: 'other-tenant', title: 'Other' }),
    )
    expect(mockEvaluationRepository.listReleases(TENANT)).toHaveLength(1)
    expect(mockEvaluationRepository.listReleases(TENANT)[0]?.title).toBe(
      'Weekly check-in',
    )
  })

  it('reviewer chain: employee→HR, HR officer→HR Head, HR Head→Org Admin', () => {
    expect(resolveEvaluationReviewer(findUserById('user-employee')!).id).toBe(
      'user-hr',
    )
    expect(resolveEvaluationReviewer(findUserById('user-hr')!).id).toBe(
      'user-hr-head',
    )
    expect(resolveEvaluationReviewer(findUserById('user-hr-head')!).id).toBe(
      'user-admin',
    )
  })

  it('SoD: no self-view; HR officer cannot see HR peer submissions', () => {
    const hr = findUserById('user-hr')!
    const head = findUserById('user-hr-head')!
    const employee = findUserById('user-employee')!
    const admin = findUserById('user-admin')!

    const employeeRes: EvaluationResponse = {
      id: 'r1',
      tenantId: TENANT,
      releaseId: 'rel',
      employeeUserId: employee.id,
      employeeName: 'Sofia',
      departmentId: employee.departmentId,
      status: 'submitted',
      answers: [],
      assignedReviewerId: hr.id,
      assignedReviewerName: 'Mei Tanaka',
      createdAt: '',
      updatedAt: '',
    }
    const hrRes: EvaluationResponse = {
      ...employeeRes,
      id: 'r2',
      employeeUserId: hr.id,
      employeeName: 'Mei',
      assignedReviewerId: head.id,
      assignedReviewerName: 'Ava Chen',
    }
    const headRes: EvaluationResponse = {
      ...employeeRes,
      id: 'r3',
      employeeUserId: head.id,
      employeeName: 'Ava',
      assignedReviewerId: admin.id,
      assignedReviewerName: 'Jordan Lee',
    }

    expect(canViewEvaluationResponse(hr, employeeRes)).toBe(true)
    expect(canViewEvaluationResponse(hr, hrRes)).toBe(false)
    expect(canViewEvaluationResponse(hr, headRes)).toBe(false)
    expect(canViewEvaluationResponse(head, hrRes)).toBe(true)
    expect(canViewEvaluationResponse(head, headRes)).toBe(false)
    expect(canViewEvaluationResponse(admin, headRes)).toBe(true)
    expect(canViewEvaluationResponse(employee, employeeRes)).toBe(false)
  })

  it('validateQuestions requires prompts', () => {
    expect(() => validateQuestions([])).toThrow(/at least one/i)
    expect(() =>
      validateQuestions([
        { id: 'q1', prompt: '  ', type: 'text', required: true },
      ]),
    ).toThrow(/prompt/i)
  })
})
