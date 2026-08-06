export interface User {
  id: string
  username: string
  email: string
  emailVerifiedAt: string | null
  dateCreated: string
  // ISO timestamp of the one-time Pro purchase, or null if never bought.
  // Pro is a lifetime unlock — it never expires. See utils/access.ts.
  proPurchasedAt: string | null
  // ISO timestamp the optional Supporter subscription's paid period ends,
  // or null. Supporter does not gate features. See utils/access.ts.
  supporterUntil: string | null
  // ISO timestamp the no-card trial ends, or null. Set at registration.
  trialEndsAt: string | null
}
