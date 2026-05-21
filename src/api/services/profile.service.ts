import { User } from '../../types/user'
import { apiClient } from '../apiClient'

/**
 * Profile / account settings API client wrappers. Endpoints all live under
 * `/api/user/*` and require an authenticated, email-verified session — see
 * `user.controller.ts` in the API.
 */

export async function requestEmailChange(newEmail: string): Promise<void> {
  await apiClient.post('/user/email/request-change', { newEmail })
}

export async function confirmEmailChange(code: string): Promise<User> {
  const { data } = await apiClient.post<{ user: User }>(
    '/user/email/confirm-change',
    { code },
  )
  return data.user
}

export async function changePassword(
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await apiClient.post('/user/password', { currentPassword, newPassword })
}

export async function changeUsername(
  username: string,
): Promise<Pick<User, 'id' | 'username' | 'email'>> {
  const { data } = await apiClient.put<{
    user: Pick<User, 'id' | 'username' | 'email'>
  }>('/user/username', { username })
  return data.user
}

export interface DeleteAccountResult {
  deletedSessionsCount: number
  stripeSubscriptionCanceled: boolean
}

export async function deleteAccount(
  userId: string,
  password: string,
): Promise<DeleteAccountResult> {
  const { data } = await apiClient.post<DeleteAccountResult>(
    '/account/deletion',
    { userId, password },
  )
  return data
}
