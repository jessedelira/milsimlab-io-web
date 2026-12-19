import type { User } from '../types/user'

// Mirrors the API's util/plan.ts. The app is free for everyone — there is no
// trial and no access gating. Supporter ($10/year) is a badge/donation that
// may unlock extra perks later.

/** True while the Supporter subscription's paid period is running. */
export function isSupporter(user: User | undefined): boolean {
  if (!user?.supporterUntil) return false
  return new Date(user.supporterUntil).getTime() > Date.now()
}
