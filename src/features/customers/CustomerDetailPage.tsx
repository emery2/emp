import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  createContact,
  createTicket,
  crmKeys,
  fetchActivities,
  fetchContacts,
  fetchCustomer,
  fetchPipeline,
  fetchTickets,
  logActivity,
  updateCustomer,
  updateCustomerStatus,
} from '@/api/crm'
import { PermissionGate } from '@/access/guards'
import { PageHeader } from '@/components/shared/PageHeader'
import { QueryError } from '@/components/shared/QueryState'
import { StatCard } from '@/components/shared/StatCard'
import { StatusBadge } from '@/components/shared/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from '@/components/ui/tabs'
import {
  ACCOUNT_STATUS_LABEL,
  ACCOUNT_STATUS_VARIANT,
  ACCOUNT_TYPES,
  ACTIVITY_TYPE_LABEL,
  TICKET_PRIORITY_LABEL,
  TICKET_STATUS_LABEL,
  TICKET_STATUS_VARIANT,
  accountTypeLabel,
  displayDate,
  displayDateTime,
} from '@/features/customers/crm-copy'
import { Field, FormSelect } from '@/features/customers/crm-fields'
import {
  nextAccountActions,
  openTicketsForCustomer,
  retentionBucket,
  retentionReason,
} from '@/features/customers/crm-rules'
import { useAuth } from '@/hooks/useAuth'
import { useTenant } from '@/hooks/useTenant'
import { formatCurrency } from '@/lib/formatters'
import type {
  CrmActivityType,
  CrmTicketPriority,
  CustomerAccountType,
  CustomerStatus,
} from '@/types'

const TABS = ['overview', 'people', 'deals', 'tickets', 'history'] as const
type AccountTab = (typeof TABS)[number]

function isTab(value: string | null): value is AccountTab {
  return TABS.includes(value as AccountTab)
}

export function CustomerDetailPage() {
  const { id = '' } = useParams()
  const [searchParams, setSearchParams] = useSearchParams()
  const tabParam = searchParams.get('tab')
  const tab: AccountTab = isTab(tabParam) ? tabParam : 'overview'
  const { user } = useAuth()
  const { tenant } = useTenant()
  const queryClient = useQueryClient()
  const [showActivity, setShowActivity] = useState(false)
  const [showTicket, setShowTicket] = useState(false)
  const [showContact, setShowContact] = useState(false)
  const [activity, setActivity] = useState({
    type: 'note' as CrmActivityType,
    subject: '',
    body: '',
  })
  const [ticket, setTicket] = useState({
    subject: '',
    description: '',
    priority: 'medium' as CrmTicketPriority,
  })
  const [contact, setContact] = useState({
    firstName: '',
    lastName: '',
    email: '',
    title: '',
  })

  const query = useQuery({
    queryKey: crmKeys.customer(tenant.id, id),
    queryFn: () => fetchCustomer(tenant.id, id),
    enabled: Boolean(id),
  })
  const contactsQuery = useQuery({
    queryKey: crmKeys.contacts(tenant.id, 'all'),
    queryFn: () => fetchContacts(tenant.id, {}),
  })
  const activitiesQuery = useQuery({
    queryKey: crmKeys.activities(tenant.id, id),
    queryFn: () => fetchActivities(tenant.id, id),
    enabled: Boolean(id),
  })
  const ticketsQuery = useQuery({
    queryKey: crmKeys.tickets(tenant.id, id),
    queryFn: () => fetchTickets(tenant.id, id),
    enabled: Boolean(id),
  })
  const pipelineQuery = useQuery({
    queryKey: crmKeys.pipeline,
    queryFn: fetchPipeline,
  })

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: crmKeys.all })
    void queryClient.invalidateQueries({ queryKey: ['contacts'] })
  }

  const setTab = (next: string) => {
    setSearchParams(next === 'overview' ? {} : { tab: next })
  }

  const logMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return logActivity(tenant.id, user, {
        customerId: id,
        ...activity,
      })
    },
    onSuccess: () => {
      invalidate()
      setActivity({ type: 'note', subject: '', body: '' })
      setShowActivity(false)
      toast.success('Logged on the relationship history')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const ticketMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      return createTicket(tenant.id, user, { customerId: id, ...ticket })
    },
    onSuccess: () => {
      invalidate()
      setTicket({ subject: '', description: '', priority: 'medium' })
      setShowTicket(false)
      toast.success('Ticket opened')
      setTab('tickets')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const contactMutation = useMutation({
    mutationFn: () => {
      if (!user) throw new Error('Not signed in')
      const customer = query.data
      return createContact(tenant.id, user, {
        ...contact,
        phone: '',
        company: customer?.name ?? '',
        customerId: id,
      })
    },
    onSuccess: () => {
      invalidate()
      setContact({ firstName: '', lastName: '', email: '', title: '' })
      setShowContact(false)
      toast.success('Person added')
      setTab('people')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const statusMutation = useMutation({
    mutationFn: (status: CustomerStatus) =>
      updateCustomerStatus(tenant.id, id, status),
    onSuccess: () => {
      invalidate()
      toast.success('Account health updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const typeMutation = useMutation({
    mutationFn: (accountType: CustomerAccountType) =>
      updateCustomer(tenant.id, id, { accountType }),
    onSuccess: () => {
      invalidate()
      toast.success('Account type updated')
    },
    onError: (error: Error) => toast.error(error.message),
  })

  const customer = query.data
  const contacts = useMemo(
    () =>
      (contactsQuery.data ?? []).filter(
        (c) => c.customerId === customer?.id || c.company === customer?.name,
      ),
    [contactsQuery.data, customer],
  )
  const deals = useMemo(
    () =>
      (pipelineQuery.data?.deals ?? []).filter(
        (d) => d.company === customer?.name,
      ),
    [pipelineQuery.data, customer],
  )
  const tickets = ticketsQuery.data ?? []
  const openTickets = customer
    ? openTicketsForCustomer(tickets, customer.id)
    : []

  if (query.isLoading) {
    return (
      <div className="space-y-3">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  }

  if (query.isError || !customer) {
    return (
      <QueryError
        message={query.error instanceof Error ? query.error.message : undefined}
        onRetry={() => void query.refetch()}
      />
    )
  }

  const bucket = retentionBucket(customer)
  const actions = nextAccountActions({
    customer,
    contactCount: contacts.length,
    openTicketCount: openTickets.length,
  })

  const runAction = (actionId: string) => {
    if (actionId === 'add-contact') {
      setTab('people')
      setShowContact(true)
      return
    }
    if (actionId === 'review-tickets') {
      setTab('tickets')
      return
    }
    setTab('history')
    setShowActivity(true)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={customer.name}
        description={`${accountTypeLabel(customer.accountType)} · ${customer.ownerName || 'Unassigned'}`}
        backTo="/crm/customers"
        breadcrumbs={[
          { label: 'CRM' },
          { label: 'Accounts', href: '/crm/customers' },
          { label: customer.name },
        ]}
        actions={
          <StatusBadge variant={ACCOUNT_STATUS_VARIANT[bucket]} dot>
            {ACCOUNT_STATUS_LABEL[bucket]}
          </StatusBadge>
        }
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard label="Health" value={customer.healthScore} />
        <StatCard
          label="Value"
          value={formatCurrency(customer.lifetimeValue)}
        />
        <StatCard label="Open tickets" value={openTickets.length} />
        <StatCard label="Renewal" value={displayDate(customer.renewalDate)} />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-start justify-between gap-3">
          <div>
            <CardTitle>Next actions</CardTitle>
            <p className="text-sm text-text-secondary">
              {retentionReason(customer)}
            </p>
          </div>
        </CardHeader>
        <CardContent className="grid gap-2 md:grid-cols-3">
          {actions.map((action) => (
            <button
              key={action.id}
              type="button"
              className="bg-surface-hover px-3 py-3 text-left hover:bg-sidebar-active"
              onClick={() => runAction(action.id)}
            >
              <p className="text-sm font-medium">{action.label}</p>
              <p className="text-xs text-text-muted">{action.detail}</p>
            </button>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Tabs value={tab} onValueChange={setTab}>
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="people">
                People ({contacts.length})
              </TabsTrigger>
              <TabsTrigger value="deals">Deals ({deals.length})</TabsTrigger>
              <TabsTrigger value="tickets">
                Tickets ({tickets.length})
              </TabsTrigger>
              <TabsTrigger value="history">History</TabsTrigger>
            </TabsList>

            <TabsContent value="overview">
              <Card>
                <CardHeader>
                  <CardTitle>Account details</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4 sm:grid-cols-2">
                  <Field label="Email" value={customer.email} />
                  <Field label="Phone" value={customer.phone} />
                  <Field
                    label="Last activity"
                    value={displayDate(customer.lastActivityAt)}
                  />
                  <Field
                    label="Account type"
                    value={accountTypeLabel(customer.accountType)}
                  />
                  <div className="sm:col-span-2">
                    <Field label="Notes" value={customer.notes} />
                  </div>
                  <PermissionGate permission="crm.leads.manage">
                    <FormSelect
                      id="account-type"
                      label="Change type"
                      value={customer.accountType}
                      onChange={(value) =>
                        typeMutation.mutate(value as CustomerAccountType)
                      }
                    >
                      {ACCOUNT_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>
                          {item.label}
                        </option>
                      ))}
                    </FormSelect>
                  </PermissionGate>
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="people">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>People</CardTitle>
                  <PermissionGate permission="crm.leads.manage">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowContact((v) => !v)}
                    >
                      {showContact ? 'Cancel' : 'Add person'}
                    </Button>
                  </PermissionGate>
                </CardHeader>
                <CardContent className="space-y-3">
                  {showContact ? (
                    <form
                      className="grid gap-3 sm:grid-cols-2"
                      onSubmit={(e) => {
                        e.preventDefault()
                        contactMutation.mutate()
                      }}
                    >
                      <div>
                        <Label htmlFor="p-first">First name</Label>
                        <Input
                          id="p-first"
                          required
                          value={contact.firstName}
                          onChange={(e) =>
                            setContact({
                              ...contact,
                              firstName: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-last">Last name</Label>
                        <Input
                          id="p-last"
                          required
                          value={contact.lastName}
                          onChange={(e) =>
                            setContact({
                              ...contact,
                              lastName: e.target.value,
                            })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-title">Role</Label>
                        <Input
                          id="p-title"
                          placeholder="Stakeholder, buyer, plant lead…"
                          value={contact.title}
                          onChange={(e) =>
                            setContact({ ...contact, title: e.target.value })
                          }
                        />
                      </div>
                      <div>
                        <Label htmlFor="p-email">Email</Label>
                        <Input
                          id="p-email"
                          value={contact.email}
                          onChange={(e) =>
                            setContact({ ...contact, email: e.target.value })
                          }
                        />
                      </div>
                      <Button type="submit" disabled={contactMutation.isPending}>
                        Save person
                      </Button>
                    </form>
                  ) : null}
                  {contacts.length ? (
                    <ul className="divide-y divide-divider">
                      {contacts.map((c) => (
                        <li
                          key={c.id}
                          className="flex items-center justify-between py-2 text-sm"
                        >
                          <div>
                            <Link
                              to={`/customers/contacts/${c.id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              {c.firstName} {c.lastName}
                            </Link>
                            <p className="text-xs text-text-muted">
                              {c.title || 'No role'} · {c.email || 'No email'}
                            </p>
                          </div>
                          <span className="text-xs text-text-muted">
                            {c.ownerName}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-text-muted">
                      No people linked yet. Add a stakeholder to start outreach.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="deals">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Deals</CardTitle>
                  <Button type="button" size="sm" variant="ghost" asChild>
                    <Link to="/customers/pipeline">Open pipeline</Link>
                  </Button>
                </CardHeader>
                <CardContent>
                  {deals.length ? (
                    <ul className="divide-y divide-divider">
                      {deals.map((d) => (
                        <li
                          key={d.id}
                          className="flex items-center justify-between py-2 text-sm"
                        >
                          <div>
                            <p className="font-medium">{d.title}</p>
                            <p className="text-xs text-text-muted">
                              {d.ownerName} · close {displayDate(d.expectedCloseDate)}
                            </p>
                          </div>
                          <span className="tabular-nums">
                            {formatCurrency(d.value)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-text-muted">
                      No deals for this account. Track opportunities on the
                      pipeline.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="tickets">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Tickets</CardTitle>
                  <PermissionGate permission="crm.leads.manage">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowTicket((v) => !v)}
                    >
                      {showTicket ? 'Cancel' : 'Open ticket'}
                    </Button>
                  </PermissionGate>
                </CardHeader>
                <CardContent className="space-y-3">
                  {showTicket ? (
                    <form
                      className="grid gap-3 sm:grid-cols-2"
                      onSubmit={(e) => {
                        e.preventDefault()
                        ticketMutation.mutate()
                      }}
                    >
                      <div className="sm:col-span-2">
                        <Label htmlFor="t-subject">What happened?</Label>
                        <Input
                          id="t-subject"
                          required
                          value={ticket.subject}
                          onChange={(e) =>
                            setTicket({ ...ticket, subject: e.target.value })
                          }
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <Label htmlFor="t-desc">Details</Label>
                        <Input
                          id="t-desc"
                          value={ticket.description}
                          onChange={(e) =>
                            setTicket({
                              ...ticket,
                              description: e.target.value,
                            })
                          }
                        />
                      </div>
                      <FormSelect
                        id="t-priority"
                        label="Priority"
                        value={ticket.priority}
                        onChange={(value) =>
                          setTicket({
                            ...ticket,
                            priority: value as CrmTicketPriority,
                          })
                        }
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </FormSelect>
                      <div className="flex items-end">
                        <Button
                          type="submit"
                          disabled={ticketMutation.isPending}
                        >
                          Open ticket
                        </Button>
                      </div>
                    </form>
                  ) : null}
                  {tickets.length ? (
                    <ul className="divide-y divide-divider">
                      {tickets.map((t) => (
                        <li
                          key={t.id}
                          className="flex items-center justify-between gap-3 py-2 text-sm"
                        >
                          <div>
                            <Link
                              to={`/crm/tickets/${t.id}`}
                              className="font-medium text-primary hover:underline"
                            >
                              {t.subject}
                            </Link>
                            <p className="text-xs text-text-muted">
                              {TICKET_STATUS_LABEL[t.status]} ·{' '}
                              {TICKET_PRIORITY_LABEL[t.priority]}
                            </p>
                          </div>
                          <StatusBadge
                            variant={TICKET_STATUS_VARIANT[t.status]}
                            dot
                          >
                            {TICKET_STATUS_LABEL[t.status]}
                          </StatusBadge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-text-muted">
                      No tickets on this account. Open one when something needs
                      follow-up.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            <TabsContent value="history">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between">
                  <CardTitle>Relationship log</CardTitle>
                  <PermissionGate permission="crm.leads.manage">
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setShowActivity((v) => !v)}
                    >
                      {showActivity ? 'Cancel' : 'Log activity'}
                    </Button>
                  </PermissionGate>
                </CardHeader>
                <CardContent className="space-y-3">
                  {showActivity ? (
                    <form
                      className="grid gap-3"
                      onSubmit={(e) => {
                        e.preventDefault()
                        logMutation.mutate()
                      }}
                    >
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormSelect
                          id="act-type"
                          label="Type"
                          value={activity.type}
                          onChange={(value) =>
                            setActivity({
                              ...activity,
                              type: value as CrmActivityType,
                            })
                          }
                        >
                          <option value="call">Call</option>
                          <option value="email">Email</option>
                          <option value="meeting">Meeting</option>
                          <option value="note">Note</option>
                          <option value="document">Document</option>
                        </FormSelect>
                        <div>
                          <Label htmlFor="act-subject">Subject</Label>
                          <Input
                            id="act-subject"
                            required
                            value={activity.subject}
                            onChange={(e) =>
                              setActivity({
                                ...activity,
                                subject: e.target.value,
                              })
                            }
                          />
                        </div>
                      </div>
                      <div>
                        <Label htmlFor="act-body">Details</Label>
                        <Input
                          id="act-body"
                          value={activity.body}
                          onChange={(e) =>
                            setActivity({ ...activity, body: e.target.value })
                          }
                        />
                      </div>
                      <Button type="submit" disabled={logMutation.isPending}>
                        Save to log
                      </Button>
                    </form>
                  ) : null}
                  {(activitiesQuery.data ?? []).length ? (
                    <ul className="space-y-2">
                      {(activitiesQuery.data ?? []).map((a) => (
                        <li key={a.id} className="bg-surface-hover px-3 py-2">
                          <p className="text-sm font-medium">
                            {ACTIVITY_TYPE_LABEL[a.type]} · {a.subject}
                          </p>
                          <p className="text-sm text-text-secondary">{a.body}</p>
                          <p className="text-xs text-text-muted">
                            {a.actorName} · {displayDateTime(a.at)}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-text-muted">
                      No calls, meetings, or notes yet.
                    </p>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Retention</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Field
                label="Status"
                value={ACCOUNT_STATUS_LABEL[bucket]}
              />
              <Field label="Why" value={retentionReason(customer)} />
              <PermissionGate permission="crm.leads.manage">
                <div className="flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => statusMutation.mutate('at_risk')}
                  >
                    Needs attention
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={() => statusMutation.mutate('active')}
                  >
                    Mark active
                  </Button>
                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => statusMutation.mutate('churned')}
                  >
                    Mark lost
                  </Button>
                </div>
              </PermissionGate>
              <Button type="button" variant="ghost" asChild>
                <Link to="/crm/retention">Open retention queue</Link>
              </Button>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Quick links</CardTitle>
            </CardHeader>
            <CardContent className="flex flex-col gap-2 text-sm">
              <Link to="/crm/tickets" className="text-primary hover:underline">
                Ticket queue
              </Link>
              <Link
                to="/customers/contacts"
                className="text-primary hover:underline"
              >
                All people
              </Link>
              <Link
                to="/customers/pipeline"
                className="text-primary hover:underline"
              >
                Pipeline
              </Link>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
