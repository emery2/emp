import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { ColumnDef } from '@tanstack/react-table'
import { ClipboardList } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import {
  createAndReleaseEvaluation,
  evaluationKeys,
  fetchEvaluationReleases,
} from '@/api/evaluations'
import { DataTable } from '@/components/shared/DataTable'
import { PageHeader } from '@/components/shared/PageHeader'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  fromDraftQuestions,
  QuestionnaireBuilder,
  toDraftQuestions,
  type DraftQuestion,
} from '@/features/evaluations/QuestionnaireBuilder'
import { EvaluationReleaseStatusBadge } from '@/features/evaluations/evaluation-status'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'
import { featureConfigDefaults } from '@/modules/feature-schemas'
import { DEFAULT_EVALUATION_QUESTIONS } from '@/types/evaluation'
import type { EvaluationRelease } from '@/types/evaluation'

const schema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  cadence: z.enum(['weekly', 'monthly']),
  opensAt: z.string().min(1, 'Open date required'),
  closesAt: z.string().min(1, 'Close date required'),
})

type FormValues = z.infer<typeof schema>

function toIsoFromLocal(value: string): string {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) throw new Error('Invalid date')
  return d.toISOString()
}

function defaultWindow(cadence: 'weekly' | 'monthly'): {
  opensAt: string
  closesAt: string
} {
  const open = new Date()
  open.setMinutes(0, 0, 0)
  const close = new Date(open)
  close.setDate(close.getDate() + (cadence === 'weekly' ? 7 : 30))
  const fmt = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
  }
  return { opensAt: fmt(open), closesAt: fmt(close) }
}

export function EvaluationsHrPage() {
  const { user } = useAuth()
  const { tenant } = useTenant()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const defaults = featureConfigDefaults('hr.evaluations')
  const windowDefaults = defaultWindow(defaults.defaultCadence)
  const [draftQuestions, setDraftQuestions] = useState<DraftQuestion[]>(() =>
    toDraftQuestions(DEFAULT_EVALUATION_QUESTIONS),
  )

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      title: '',
      description: '',
      cadence: defaults.defaultCadence,
      opensAt: windowDefaults.opensAt,
      closesAt: windowDefaults.closesAt,
    },
  })

  const query = useQuery({
    queryKey: evaluationKeys.releases(tenant.id),
    queryFn: () => fetchEvaluationReleases(tenant.id),
  })

  const mutation = useMutation({
    mutationFn: (values: FormValues) => {
      if (!user) throw new Error('Not signed in')
      const questions = fromDraftQuestions(
        draftQuestions,
        defaults.ratingMin,
        defaults.ratingMax,
      )
      return createAndReleaseEvaluation(tenant.id, user, {
        title: values.title,
        description: values.description,
        cadence: values.cadence,
        opensAt: toIsoFromLocal(values.opensAt),
        closesAt: toIsoFromLocal(values.closesAt),
        questions,
      })
    },
    onSuccess: (release) => {
      void queryClient.invalidateQueries({ queryKey: evaluationKeys.all })
      toast.success('Questionnaire released')
      form.reset({
        title: '',
        description: '',
        cadence: defaults.defaultCadence,
        ...defaultWindow(defaults.defaultCadence),
      })
      setDraftQuestions(toDraftQuestions(DEFAULT_EVALUATION_QUESTIONS))
      navigate(`/evaluations/hr/${release.id}`)
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const columns = useMemo<ColumnDef<EvaluationRelease>[]>(
    () => [
      { accessorKey: 'title', header: 'Title' },
      { accessorKey: 'cadence', header: 'Cadence' },
      {
        id: 'window',
        header: 'Window',
        cell: ({ row }) =>
          `${new Date(row.original.opensAt).toLocaleDateString()} → ${new Date(row.original.closesAt).toLocaleDateString()}`,
      },
      {
        accessorKey: 'status',
        header: 'Status',
        cell: ({ row }) => (
          <EvaluationReleaseStatusBadge status={row.original.status} />
        ),
      },
      { accessorKey: 'createdByName', header: 'Released by' },
    ],
    [],
  )

  return (
    <div className="space-y-8">
      <PageHeader
        title="Evaluations"
        description="Build a custom questionnaire, release it weekly or monthly, and review responses for people assigned to you."
      />

      <div className="space-y-2 bg-surface p-4 text-sm text-text-secondary">
        <p className="font-semibold text-text-primary">Who reviews whom</p>
        <ul className="list-inside list-disc space-y-1">
          <li>Employees → HR Officer</li>
          <li>HR Officer → HR Head (not peer HR)</li>
          <li>HR Head → Organization Administrator (fallback: CEO)</li>
        </ul>
        <p className="text-xs text-text-muted">
          No self-review. Your own submission never appears in this queue.
        </p>
      </div>

      <form
        className="space-y-4 bg-surface p-4"
        onSubmit={form.handleSubmit((values) => mutation.mutate(values))}
        noValidate
      >
        <h2 className="text-sm font-semibold text-text-primary">
          Release questionnaire
        </h2>
        <div className="space-y-2">
          <Label htmlFor="title">Title</Label>
          <Input
            id="title"
            placeholder="March monthly check-in"
            {...form.register('title')}
          />
          {form.formState.errors.title ? (
            <p className="text-xs text-danger">
              {form.formState.errors.title.message}
            </p>
          ) : null}
        </div>
        <div className="space-y-2">
          <Label htmlFor="description">Description (optional)</Label>
          <Input id="description" {...form.register('description')} />
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="cadence">Cadence</Label>
            <select
              id="cadence"
              className="flex h-10 w-full bg-surface-hover px-3 text-sm"
              {...form.register('cadence')}
            >
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="opensAt">Opens</Label>
            <Input
              id="opensAt"
              type="datetime-local"
              {...form.register('opensAt')}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="closesAt">Closes</Label>
            <Input
              id="closesAt"
              type="datetime-local"
              {...form.register('closesAt')}
            />
          </div>
        </div>

        <QuestionnaireBuilder
          questions={draftQuestions}
          onChange={setDraftQuestions}
          ratingMin={defaults.ratingMin}
          ratingMax={defaults.ratingMax}
        />

        <Button type="submit" disabled={mutation.isPending}>
          {mutation.isPending ? 'Releasing…' : 'Release now'}
        </Button>
      </form>

      <DataTable
        columns={columns}
        data={query.data ?? []}
        getRowId={(row) => row.id}
        isLoading={query.isLoading}
        isError={query.isError}
        error={query.error instanceof Error ? query.error : null}
        onRetry={() => void query.refetch()}
        onRowClick={(row) => navigate(`/evaluations/hr/${row.id}`)}
        empty={{
          icon: ClipboardList,
          title: 'No questionnaires yet',
          description: 'Release one above to start collecting responses.',
        }}
      />
    </div>
  )
}
