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
    <nav class="border-b border-steel-200 bg-white">
      <div class="mx-auto flex max-w-7xl items-center justify-between px-6 py-3.5">
        <A
          href="/home"
          class="flex items-center gap-2.5"
        >
          {/* Squared insignia mark instead of a soft rounded logo. */}
          <span class="flex h-7 w-7 items-center justify-center bg-ink-900 font-display text-[13px] font-black text-white">
            ML
          </span>
          <span class="font-display text-[15px] font-extrabold tracking-tight text-ink-900 uppercase">
            MilSim&nbsp;Lab
          </span>
        </A>

        <div class="flex items-center gap-1">
          <A
            href="/profile"
            class="tac-label px-3 py-2 text-steel-600 transition-colors hover:bg-steel-100 hover:text-ink-900"
          >
            Profile
          </A>
          <button
            onClick={handleSignOut}
            type="button"
            class="tac-label border border-steel-300 px-3 py-2 text-steel-700 transition-colors hover:bg-steel-100 hover:text-ink-900"
          >
            Sign out
          </button>
        </div>
      </div>
    </nav>
  )
}
