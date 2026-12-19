export interface User {
  id: string
  username: string
  email: string
  emailVerifiedAt: string | null
  dateCreated: string
  // ISO timestamp the Supporter ($10/year) paid period ends, or null.
  // The app is free for everyone; Supporter is a badge.
  supporterUntil: string | null
}
