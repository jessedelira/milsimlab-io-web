import type { User } from '../types/user'

// Mirrors the API's util/plan.ts. There is no free tier: access comes from an
// open 14-day trial or a purchased Pro term (a one-time payment, not a
// subscription). When both lapse the account is read-only (can still view and
// export, not create/edit).

/** True while the account's trial window is still open. */
export function isInTrial(user: User | undefined): boolean {
  if (!user?.trialEndsAt) return false
  return new Date(user.trialEndsAt).getTime() > Date.now()
}

/** True while a purchased Pro term is still running. */
export function hasActivePro(user: User | undefined): boolean {
  if (!user?.proExpiresAt) return false
  return new Date(user.proExpiresAt).getTime() > Date.now()
}

/**
 * Can the user create/edit configs and use paid features? True during the
 * trial or while a Pro term is running.
 */
export function hasFullAccess(user: User | undefined): boolean {
  return hasActivePro(user) || isInTrial(user)
}

/** Whole days left in the trial (rounded up), 0 if none or expired. */
export function trialDaysRemaining(user: User | undefined): number {
  if (!user?.trialEndsAt) return 0
  const ms = new Date(user.trialEndsAt).getTime() - Date.now()
  if (ms <= 0) return 0
  return Math.ceil(ms / 86_400_000)
}

/** Whole days left in the Pro term (rounded up), 0 if none or expired. */
export function proDaysRemaining(user: User | undefined): number {
  if (!user?.proExpiresAt) return 0
  const ms = new Date(user.proExpiresAt).getTime() - Date.now()
  if (ms <= 0) return 0
  return Math.ceil(ms / 86_400_000)
}

export type AccessState = 'pro' | 'trial' | 'readonly'

export function accessState(user: User | undefined): AccessState {
  if (hasActivePro(user)) return 'pro'
  if (isInTrial(user)) return 'trial'
  return 'readonly'
}
