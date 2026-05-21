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
}
