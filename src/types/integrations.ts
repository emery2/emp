export type IntegrationStatus = 'disconnected' | 'connected' | 'error'

export type IntegrationId =
  | 'gmail'
  | 'google-docs'
  | 'google-sheets'
  | 'google-drive'
  | 'notion'
  | 'slack-teams'

export type EmailRoutingChannel = 'gmail' | 'in_app'

export interface IntegrationConnector {
  id: IntegrationId
  name: string
  category: string
  summary: string
  status: IntegrationStatus
  accountLabel: string | null
  scopes: string[]
  lastSyncAt: string | null
  how: string[]
}

export type EmailRoutingEventId =
  | 'leave.pending_line'
  | 'leave.hr_verify'
  | 'crm.opportunity_stage'
  | 'service.sla_breach'
  | 'erp.quotation_document'
  | 'hr.evaluation_released'
  | 'hr.evaluation_submitted'

export interface EmailRoutingRule {
  id: EmailRoutingEventId
  label: string
  description: string
  enabled: boolean
  channel: EmailRoutingChannel
}

export interface IntegrationsSnapshot {
  connectors: IntegrationConnector[]
  emailRouting: EmailRoutingRule[]
}
