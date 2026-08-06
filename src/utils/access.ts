import type { User } from '../types/user'

// Mirrors the API's util/plan.ts. There is no free tier: access comes from an
// open 14-day trial or owning Pro (a one-time lifetime purchase, not a
// subscription — it never expires). When the trial lapses without a purchase
// the account is read-only (can still view and export, not create/edit).

/** True while the account's trial window is still open. */
export function isInTrial(user: User | undefined): boolean {
  if (!user?.trialEndsAt) return false
  return new Date(user.trialEndsAt).getTime() > Date.now()
}

/** True once the user has bought Pro. Lifetime — never expires. */
export function hasPro(user: User | undefined): boolean {
  return user?.proPurchasedAt != null
}

/**
 * Can the user create/edit configs and use paid features? True during the
 * trial or forever after buying Pro.
 */
export function hasFullAccess(user: User | undefined): boolean {
  return hasPro(user) || isInTrial(user)
}

/** Whole days left in the trial (rounded up), 0 if none or expired. */
export function trialDaysRemaining(user: User | undefined): number {
  if (!user?.trialEndsAt) return 0
  const ms = new Date(user.trialEndsAt).getTime() - Date.now()
  if (ms <= 0) return 0
  return Math.ceil(ms / 86_400_000)
}

/**
 * True while the optional Supporter subscription's paid period is running.
 * Supporter does not gate app features — it buys priority support and
 * direct feature requests.
 */
export function isSupporter(user: User | undefined): boolean {
  if (!user?.supporterUntil) return false
  return new Date(user.supporterUntil).getTime() > Date.now()
}

export type AccessState = 'pro' | 'trial' | 'readonly'

export function accessState(user: User | undefined): AccessState {
  if (hasPro(user)) return 'pro'
  if (isInTrial(user)) return 'trial'
  return 'readonly'
}
