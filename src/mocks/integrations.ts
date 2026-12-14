import type {
  EmailRoutingRule,
  IntegrationConnector,
  IntegrationsSnapshot,
} from '@/types/integrations'

/** Mutable demo state — Gmail starts disconnected so Connect is visible. */
let connectors: IntegrationConnector[] = [
  {
    id: 'gmail',
    name: 'Gmail',
    category: 'Email',
    summary:
      'Route leave, CRM, and Service Desk notifications through the inboxes your team already uses.',
    status: 'disconnected',
    accountLabel: null,
    scopes: ['Send mail as EMP', 'Read labels for delivery status'],
    lastSyncAt: null,
    how: [
      'Approval requests and SLA alerts land in Gmail threads',
      'Reply-to-approve paths for line managers on the go',
      'Customer and partner mail stays linked to Party records',
    ],
  },
  {
    id: 'google-docs',
    name: 'Google Docs',
    category: 'Documents',
    summary:
      'Keep policies, offer letters, and deal notes in Docs without breaking EMP’s document trail.',
    status: 'connected',
    accountLabel: 'docs@norf.example',
    scopes: ['Create and edit documents', 'Share with EMP users'],
    lastSyncAt: '2026-12-14T10:12:00Z',
    how: [
      'Attach live Docs to leave, opportunities, and tickets',
      'HR packs and SOWs open in the editor people know',
      'EMP stores the link + audit; Google keeps version history',
    ],
  },
  {
    id: 'google-sheets',
    name: 'Google Sheets',
    category: 'Spreadsheets',
    summary:
      'Export pipelines, headcount, and scorecards to Sheets for ad-hoc analysis.',
    status: 'disconnected',
    accountLabel: null,
    scopes: ['Create spreadsheets', 'Update named ranges'],
    lastSyncAt: null,
    how: [
      'One-click exports from CRM, EPM, and Projects',
      'Scheduled sync for department planning workbooks',
      'Finance and HoDs model scenarios without leaving Sheets',
    ],
  },
  {
    id: 'google-drive',
    name: 'Google Drive',
    category: 'Files',
    summary:
      'Central file storage for contracts, IDs, and attachments with permission-aware links.',
    status: 'disconnected',
    accountLabel: null,
    scopes: ['Upload files', 'Manage shared drives'],
    lastSyncAt: null,
    how: [
      'Uploads land in Drive folders by module',
      'Shared drives for HR and Legal with EMP ACL checks',
      'Expiry reminders for agreements and partner packs',
    ],
  },
  {
    id: 'notion',
    name: 'Notion',
    category: 'Knowledge',
    summary:
      'Publish playbooks and project wikis in Notion while EMP remains the system of record.',
    status: 'disconnected',
    accountLabel: null,
    scopes: ['Create pages', 'Read workspace'],
    lastSyncAt: null,
    how: [
      'Push project briefs and handoff notes into Notion pages',
      'Embed EMP status next to team docs',
      'Search company knowledge without duplicating employee masters',
    ],
  },
  {
    id: 'slack-teams',
    name: 'Slack & Teams',
    category: 'Chat',
    summary:
      'Surface approvals and ticket pings where conversations already happen.',
    status: 'disconnected',
    accountLabel: null,
    scopes: ['Post to channels', 'Send direct messages'],
    lastSyncAt: null,
    how: [
      'Channel alerts for leave queues and deal stage changes',
      'Deep links back into the EMP record',
      'Quiet hours and role-based routing per department',
    ],
  },
]

let emailRouting: EmailRoutingRule[] = [
  {
    id: 'leave.pending_line',
    label: 'Leave pending line approval',
    description: 'Notify the manager when a direct report submits leave.',
    enabled: true,
    channel: 'gmail',
  },
  {
    id: 'leave.hr_verify',
    label: 'Leave HR verification',
    description: 'Notify HR when a request is ready for verification.',
    enabled: true,
    channel: 'gmail',
  },
  {
    id: 'crm.opportunity_stage',
    label: 'CRM opportunity stage change',
    description: 'Alert owners when a deal moves stage.',
    enabled: false,
    channel: 'in_app',
  },
  {
    id: 'hr.evaluation_released',
    label: 'Evaluation questionnaire released',
    description: 'In-app popup when HR releases a weekly/monthly questionnaire.',
    enabled: true,
    channel: 'in_app',
  },
  {
    id: 'hr.evaluation_submitted',
    label: 'Evaluation submitted to reviewer',
    description: 'Notify the assigned reviewer (HR Head for HR staff).',
    enabled: true,
    channel: 'in_app',
  },
  {
    id: 'service.sla_breach',
    label: 'Service Desk SLA breach',
    description: 'Escalate when a ticket breaches SLA.',
    enabled: true,
    channel: 'gmail',
  },
  {
    id: 'erp.quotation_document',
    label: 'Quotation document email',
    description:
      'Send branded quotation PDF via Gmail when sales marks a quote sent.',
    enabled: true,
    channel: 'gmail',
  },
]

export function readIntegrationsSnapshot(): IntegrationsSnapshot {
  return {
    connectors: connectors.map((c) => ({ ...c, scopes: [...c.scopes], how: [...c.how] })),
    emailRouting: emailRouting.map((r) => ({ ...r })),
  }
}

export function connectConnector(id: string): IntegrationsSnapshot {
  connectors = connectors.map((connector) => {
    if (connector.id !== id) return connector
    if (connector.id === 'gmail') {
      return {
        ...connector,
        status: 'connected',
        accountLabel: 'emp-notifications@norf.example',
        lastSyncAt: new Date().toISOString(),
      }
    }
    return {
      ...connector,
      status: 'connected',
      accountLabel: connector.accountLabel ?? `${connector.id}@norf.example`,
      lastSyncAt: new Date().toISOString(),
    }
  })
  return readIntegrationsSnapshot()
}

export function disconnectConnector(id: string): IntegrationsSnapshot {
  connectors = connectors.map((connector) => {
    if (connector.id !== id) return connector
    return {
      ...connector,
      status: 'disconnected',
      accountLabel: null,
      lastSyncAt: null,
    }
  })
  return readIntegrationsSnapshot()
}

export function replaceEmailRouting(
  next: EmailRoutingRule[],
): IntegrationsSnapshot {
  emailRouting = next.map((r) => ({ ...r }))
  return readIntegrationsSnapshot()
}

export function getGmailConnector() {
  return connectors.find((connector) => connector.id === 'gmail') ?? null
}

export function assertGmailReadyForDocuments(): {
  from: string
} {
  const gmail = getGmailConnector()
  if (!gmail || gmail.status !== 'connected' || !gmail.accountLabel) {
    throw new Error(
      'Connect Gmail in Settings → Integrations before emailing documents',
    )
  }
  const rule = emailRouting.find((item) => item.id === 'erp.quotation_document')
  if (rule && (!rule.enabled || rule.channel !== 'gmail')) {
    throw new Error(
      'Enable “Quotation document email” routing (Gmail channel) in Integrations',
    )
  }
  return { from: gmail.accountLabel }
}
