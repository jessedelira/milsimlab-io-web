import { apiClient } from '../apiClient'

export type PaidTier = 'pro'

export async function createCheckoutSession(tier: PaidTier): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-checkout-session',
    { tier },
  )
  return data.url
}

export async function createPortalSession(): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-portal-session',
  )
  return data.url
}
