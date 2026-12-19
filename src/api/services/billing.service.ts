import { apiClient } from '../apiClient'

/**
 * Starts the Supporter subscription ($10/year) checkout. The app itself is
 * free for everyone; Supporter is a badge/donation. Returns the Stripe
 * Checkout URL.
 */
export async function createCheckoutSession(): Promise<string> {
  const { data } = await apiClient.post<{ url: string }>(
    '/billing/create-checkout-session',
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
