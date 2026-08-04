export interface User {
  id: string
  username: string
  email: string
  emailVerifiedAt: string | null
  dateCreated: string
  // ISO timestamp the purchased Pro term ends, or null. Pro is a one-time
  // purchase — each purchase extends this. See utils/access.ts.
  proExpiresAt: string | null
  // ISO timestamp the no-card trial ends, or null. Set at registration.
  trialEndsAt: string | null
}
