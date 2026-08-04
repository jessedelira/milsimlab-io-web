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
