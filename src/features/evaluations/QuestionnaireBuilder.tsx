import { Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import type { EvaluationQuestion, EvaluationQuestionType } from '@/types/evaluation'

export type DraftQuestion = {
  key: string
  prompt: string
  type: EvaluationQuestionType
  required: boolean
}

export function toDraftQuestions(
  questions: EvaluationQuestion[],
): DraftQuestion[] {
  return questions.map((q, i) => ({
    key: q.id || `draft-${i}`,
    prompt: q.prompt,
    type: q.type,
    required: q.required,
  }))
}

export function fromDraftQuestions(
  drafts: DraftQuestion[],
  ratingMin: number,
  ratingMax: number,
): EvaluationQuestion[] {
  return drafts.map((d, i) => ({
    id: d.key.startsWith('draft-') ? `q-${Date.now()}-${i}` : d.key,
    prompt: d.prompt,
    type: d.type,
    required: d.required,
    ratingMin: d.type === 'rating' ? ratingMin : undefined,
    ratingMax: d.type === 'rating' ? ratingMax : undefined,
  }))
}

export function QuestionnaireBuilder({
  questions,
  onChange,
  ratingMin,
  ratingMax,
}: {
  questions: DraftQuestion[]
  onChange: (next: DraftQuestion[]) => void
  ratingMin: number
  ratingMax: number
}) {
  function update(index: number, patch: Partial<DraftQuestion>) {
    onChange(
      questions.map((q, i) => (i === index ? { ...q, ...patch } : q)),
    )
  }

  function remove(index: number) {
    onChange(questions.filter((_, i) => i !== index))
  }

  function add(type: EvaluationQuestionType) {
    onChange([
      ...questions,
      {
        key: `draft-${Date.now()}-${questions.length}`,
        prompt: '',
        type,
        required: true,
      },
    ])
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Label>Questions</Label>
        <p className="text-xs text-text-muted">
          Rating bars use {ratingMin}–{ratingMax}
        </p>
      </div>

      {questions.map((q, index) => (
        <div
          key={q.key}
          className="space-y-2 border border-divider bg-surface-hover/40 p-3"
        >
          <div className="flex items-start gap-2">
            <span className="mt-2 w-6 shrink-0 text-xs text-text-muted">
              {index + 1}.
            </span>
            <div className="min-w-0 flex-1 space-y-2">
              <Input
                placeholder="Question prompt"
                value={q.prompt}
                onChange={(e) => update(index, { prompt: e.target.value })}
              />
              <div className="flex flex-wrap items-center gap-3">
                <select
                  className="flex h-9 bg-surface px-2 text-sm"
                  value={q.type}
                  onChange={(e) =>
                    update(index, {
                      type: e.target.value as EvaluationQuestionType,
                    })
                  }
                >
                  <option value="rating">Rating bar</option>
                  <option value="text">Text</option>
                </select>
                <label className="flex items-center gap-2 text-sm text-text-secondary">
                  <input
                    type="checkbox"
                    checked={q.required}
                    onChange={(e) =>
                      update(index, { required: e.target.checked })
                    }
                  />
                  Required
                </label>
              </div>
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label="Remove question"
              onClick={() => remove(index)}
            >
              <Trash2 className="h-4 w-4" strokeWidth={1.5} />
            </Button>
          </div>
        </div>
      ))}

      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="ghost" size="sm" onClick={() => add('rating')}>
          <Plus className="mr-1 h-4 w-4" strokeWidth={1.5} />
          Rating question
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => add('text')}>
          <Plus className="mr-1 h-4 w-4" strokeWidth={1.5} />
          Text question
        </Button>
      </div>
    </div>
  )
}
