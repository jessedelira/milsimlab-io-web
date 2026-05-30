import type { User } from '../types/user'

// Mirrors the API's util/plan.ts. There is no free tier: access comes from an
// open 14-day trial or an active paid subscription. When both lapse the
// account is read-only (can still view and export, not create/edit).

/** True while the account's trial window is still open. */
export function isInTrial(user: User | undefined): boolean {
  if (!user?.trialEndsAt) return false
  return new Date(user.trialEndsAt).getTime() > Date.now()
}

/** True if the user holds a live paid subscription. */
export function hasActiveSubscription(user: User | undefined): boolean {
  return (
    user?.subscriptionTier === 'pro' &&
    (user.subscriptionStatus === 'active' ||
      user.subscriptionStatus === 'trialing')
  )
}

/**
 * Can the user create/edit configs and use paid features? True during the
 * trial or with an active subscription.
 */
export function hasFullAccess(user: User | undefined): boolean {
  return hasActiveSubscription(user) || isInTrial(user)
}

/** Whole days left in the trial (rounded up), 0 if none or expired. */
export function trialDaysRemaining(user: User | undefined): number {
  if (!user?.trialEndsAt) return 0
  const ms = new Date(user.trialEndsAt).getTime() - Date.now()
  if (ms <= 0) return 0
  return Math.ceil(ms / 86_400_000)
}

export type AccessState = 'subscribed' | 'trial' | 'readonly'

export function accessState(user: User | undefined): AccessState {
  if (hasActiveSubscription(user)) return 'subscribed'
  if (isInTrial(user)) return 'trial'
  return 'readonly'
}
