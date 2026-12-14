export type EvaluationCadence = 'weekly' | 'monthly'

export type EvaluationReleaseStatus = 'draft' | 'released' | 'closed'

export type EvaluationResponseStatus = 'draft' | 'submitted'

export type EvaluationQuestionType = 'rating' | 'text'

export interface EvaluationQuestion {
  id: string
  prompt: string
  type: EvaluationQuestionType
  required: boolean
  /** For rating questions — inclusive scale. */
  ratingMin?: number
  ratingMax?: number
}

export interface EvaluationRelease {
  id: string
  tenantId: string
  title: string
  description: string
  cadence: EvaluationCadence
  status: EvaluationReleaseStatus
  opensAt: string
  closesAt: string
  questions: EvaluationQuestion[]
  createdByUserId: string
  createdByName: string
  releasedAt?: string
  closedAt?: string
  createdAt: string
  updatedAt: string
  /** Feature config version when released (rules frozen). */
  configVersionId?: string
}

export interface EvaluationAnswer {
  questionId: string
  ratingValue?: number
  textValue?: string
}

export interface EvaluationResponse {
  id: string
  tenantId: string
  releaseId: string
  employeeUserId: string
  employeeName: string
  departmentId: string
  status: EvaluationResponseStatus
  answers: EvaluationAnswer[]
  /** Who reviews this submission (SoD: never the subject). */
  assignedReviewerId: string
  assignedReviewerName: string
  submittedAt?: string
  createdAt: string
  updatedAt: string
}

export const DEFAULT_EVALUATION_QUESTIONS: EvaluationQuestion[] = [
  {
    id: 'q-overall',
    prompt: 'Overall, how do you rate your performance this period?',
    type: 'rating',
    required: true,
    ratingMin: 1,
    ratingMax: 5,
  },
  {
    id: 'q-wins',
    prompt: 'What were your main accomplishments?',
    type: 'text',
    required: true,
  },
  {
    id: 'q-blockers',
    prompt: 'What blocked you, and what support do you need?',
    type: 'text',
    required: false,
  },
  {
    id: 'q-next',
    prompt: 'What will you focus on next period?',
    type: 'text',
    required: true,
  },
]
