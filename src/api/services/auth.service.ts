import { User } from '../../types/user'
import { apiClient } from '../apiClient'

interface LoginRequestDto {
  username: string
  password: string
}

interface LoginResponseDto {
  user: User
}

export async function login(
  loginDto: LoginRequestDto,
): Promise<LoginResponseDto> {
  const { data } = await apiClient.post<LoginResponseDto>(
    '/auth/login',
    loginDto,
  )
  return data
}

interface RegisterUserDto {
  username: string
  email: string
  password: string
}

export async function registerUser(registerUser: RegisterUserDto) {
  await apiClient.post('/auth/register', registerUser)
}

interface VerifySessionResponseDto {
  authenticated: boolean
  user: User
}

export async function verifySession() {
  const { data } = await apiClient.get<VerifySessionResponseDto>(
    `/auth/session`,
    { withCredentials: true },
  )

  return data
}

export async function logout() {
  // Best effort: clear the server-side session, but never reject. Sign-out
  // must always succeed client-side (the caller clears the user + redirects),
  // even if the request fails because the session already expired or the
  // network hiccuped — otherwise the sign-out button appears to do nothing.
  try {
    await apiClient.post('/auth/logout')
  } catch {
    // swallow — the caller still clears local auth state
  }
}

export async function verifyEmail(code: string): Promise<{ user: User }> {
  const { data } = await apiClient.post<{ user: User }>('/auth/verify-email', {
    code,
  })
  return data
}

export async function resendVerification(): Promise<void> {
  await apiClient.post('/auth/resend-verification')
}
