import { delay } from '@/mocks/delay'
import {
  connectConnector,
  disconnectConnector,
  readIntegrationsSnapshot,
  replaceEmailRouting,
} from '@/mocks/integrations'
import type {
  EmailRoutingRule,
  IntegrationId,
  IntegrationsSnapshot,
} from '@/types/integrations'

export const integrationKeys = {
  all: ['integrations'] as const,
  snapshot: ['integrations', 'snapshot'] as const,
}

export async function fetchIntegrations(): Promise<IntegrationsSnapshot> {
  await delay()
  return readIntegrationsSnapshot()
}

export async function connectIntegration(
  id: IntegrationId,
): Promise<IntegrationsSnapshot> {
  await delay(400)
  return connectConnector(id)
}

export async function disconnectIntegration(
  id: IntegrationId,
): Promise<IntegrationsSnapshot> {
  await delay(250)
  return disconnectConnector(id)
}

export async function updateEmailRouting(
  rules: EmailRoutingRule[],
): Promise<IntegrationsSnapshot> {
  await delay(200)
  return replaceEmailRouting(rules)
}
