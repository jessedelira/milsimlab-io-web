import { A, useNavigate } from '@solidjs/router'

import { logout } from '../../api/services/auth.service'
import { useAuth } from '../../contexts/auth-context'

export function NavigationBar() {
  const navigate = useNavigate()
  const { setUser } = useAuth()

  async function handleSignOut() {
    await logout()
    setUser(undefined)
    navigate('/login')
  }

  return (
    <nav class="border-b border-gray-100 bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <A
          href="/home"
          class="flex items-center gap-2 text-lg font-semibold tracking-tight text-gray-900"
        >
          MilSim Lab
        </A>

        <div class="flex items-center gap-2">
          <A
            href="/profile"
            class="rounded-full px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
          >
            Profile
          </A>
          <button
            onClick={handleSignOut}
            class="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
            type="button"
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  )
}
