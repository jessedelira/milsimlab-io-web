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
  await apiClient.post('/auth/logout')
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
