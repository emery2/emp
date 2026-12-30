export type Role =
  | 'super_admin'
  | 'org_admin'
  | 'dept_manager'
  | 'supervisor'
  | 'employee'
  | 'external'

export type FeatureFlag =
  | 'crm.enabled'
  | 'hr.leave'
  | 'hr.attendance'
  | 'automation.beta'
  | 'reports.advanced'

export type StatusBadgeVariant =
  | 'success'
  | 'warning'
  | 'danger'
  | 'info'
  | 'neutral'

export interface Tenant {
  id: string
  name: string
  primaryColor: string
  logoUrl?: string
}

export interface User {
  id: string
  email: string
  firstName: string
  lastName: string
  role: Role
  departmentId?: string
  departmentName?: string
  avatarUrl?: string
  tenantId: string
}

export interface Department {
  id: string
  name: string
  managerName: string
  employeeCount: number
}

export interface Employee {
  id: string
  employeeNumber: string
  firstName: string
  lastName: string
  email: string
  title: string
  departmentId: string
  departmentName: string
  managerName?: string
  status: 'active' | 'on_leave' | 'inactive'
  hireDate: string
  location: string
  phone: string
}

export interface LeaveRequest {
  id: string
  employeeId: string
  employeeName: string
  departmentName: string
  type: 'vacation' | 'sick' | 'personal' | 'unpaid'
  startDate: string
  endDate: string
  days: number
  status: 'pending' | 'approved' | 'rejected'
  reason?: string
}

export interface AttendanceRecord {
  id: string
  employeeId: string
  employeeName: string
  departmentName: string
  date: string
  checkIn?: string
  checkOut?: string
  status: 'present' | 'late' | 'absent' | 'remote'
  hours: number
}

export interface Lead {
  id: string
  name: string
  company: string
  email: string
  phone: string
  source: string
  status: 'new' | 'contacted' | 'qualified' | 'disqualified'
  ownerName: string
  estimatedValue: number
  createdAt: string
}

export interface Contact {
  id: string
  tenantId?: string
  customerId?: string
  firstName: string
  lastName: string
  email: string
  phone: string
  company: string
  title: string
  ownerName: string
  status: 'active' | 'inactive'
  lifetimeValue: number
  lastActivityAt: string
  notes?: string
}

export type CustomerStatus = 'active' | 'at_risk' | 'churned'

/** Org-type tag on a Customer record. UI calls the record an Account. */
export type CustomerAccountType =
  | 'agency'
  | 'technology'
  | 'industrial'
  | 'corporate'
  | 'other'

export interface Customer {
  id: string
  tenantId: string
  name: string
  email: string
  phone: string
  ownerName: string
  status: CustomerStatus
  accountType: CustomerAccountType
  lifetimeValue: number
  healthScore: number
  renewalDate: string
  lastActivityAt: string
  notes?: string
  createdAt: string
}

export type CrmActivityType = 'call' | 'email' | 'meeting' | 'note' | 'document'

export interface CrmActivity {
  id: string
  tenantId: string
  customerId: string
  contactId?: string
  type: CrmActivityType
  subject: string
  body: string
  actorName: string
  at: string
}

export type CrmTicketStatus = 'open' | 'pending' | 'resolved'
export type CrmTicketPriority = 'low' | 'medium' | 'high'

export interface CrmTicket {
  id: string
  tenantId: string
  customerId: string
  customerName: string
  contactId?: string
  subject: string
  description: string
  status: CrmTicketStatus
  priority: CrmTicketPriority
  ownerName: string
  createdAt: string
  updatedAt: string
}

export interface PipelineStage {
  id: string
  title: string
  order: number
  wipLimit?: number
}

export interface Deal {
  id: string
  title: string
  company: string
  stageId: string
  value: number
  ownerName: string
  probability: number
  expectedCloseDate: string
  status?: StatusBadgeVariant
}

export interface OrgSettings {
  name: string
  legalName: string
  website: string
  industry: string
  timezone: string
  address: string
}

export interface BrandingSettings {
  primaryColor: string
  logoUrl?: string
  /** Custom shell header line (org tagline / announcement) */
  headerText?: string
  /** Custom app footer line (legal / contact) */
  footerText?: string
}

export interface OrgUser {
  id: string
  name: string
  email: string
  role: Role
  departmentName: string
  status: 'active' | 'invited' | 'disabled'
}

export interface DashboardStats {
  headcount: number
  headcountDelta: string
  openLeave: number
  openLeaveDelta: string
  pipelineValue: number
  pipelineDelta: string
  openTickets: number
  openTicketsDelta: string
}

export interface ChartPoint {
  label: string
  value: number
}

export interface NamedCount {
  label: string
  value: number
  color?: string
}

export interface StackedActivityPoint {
  label: string
  call: number
  meeting: number
  task: number
}

export interface CrmOverviewData {
  newContactsThisMonth: number
  contactsAddedOverTime: ChartPoint[]
  contactSources: ChartPoint[]
  dealsCreatedOverTime: ChartPoint[]
  dealsByStage: NamedCount[]
  activityBreakdown: NamedCount[]
  teamActivity: StackedActivityPoint[]
  openTickets: number
  ticketStatuses: NamedCount[]
}

export interface PaginatedResult<T> {
  data: T[]
  total: number
  page: number
  pageSize: number
}
