// 'free' means "not currently paying" (no live subscription), it is NOT a
// usable tier. Access is governed by an active subscription or an open trial;
// see utils/access.ts.
export type SubscriptionTier = 'free' | 'pro'

export interface User {
  id: string
  username: string
  email: string
  emailVerifiedAt: string | null
  dateCreated: string
  subscriptionTier: SubscriptionTier
  subscriptionStatus: string | null
  subscriptionPeriodEnd: string | null
  // ISO timestamp the no-card trial ends, or null. Set at registration.
  trialEndsAt: string | null
}
