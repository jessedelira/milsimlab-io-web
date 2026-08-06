import { apiClient } from '../apiClient'

/**
 * Starts the one-time Pro purchase (a single Stripe payment — no
 * subscription, no card kept on file). Returns the Stripe Checkout URL.
 */
export async function createCheckoutSession(): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-checkout-session',
  )
  return data.url
}

/**
 * Starts the optional Supporter subscription ($10/year — priority support
 * and direct feature requests). Returns the Stripe Checkout URL.
 */
export async function createSupporterCheckoutSession(): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-supporter-checkout-session',
  )
  return data.url
}

/**
 * Opens the Stripe billing portal, where Supporters update their card or
 * cancel. Returns the portal URL.
 */
export async function createPortalSession(): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-portal-session',
  )
  return data.url
}
