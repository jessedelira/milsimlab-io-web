import { useLocation, useNavigate } from '@solidjs/router'

import { logout } from '../../api/services/auth.service'
import { useAuth } from '../../contexts/auth-context'
import { Icon, serverStack } from '../icons'

export function NavigationBar() {
  const location = useLocation()
  const navigate = useNavigate()
  const { setUser } = useAuth()

  async function handleSignOut() {
    await logout()
    setUser(undefined)
    navigate('/login')
  }

  return (
    <nav
      aria-label="Main"
      class="bg-ink-950 text-white"
    >
      <div class="mx-auto flex max-w-7xl flex-wrap items-center gap-x-5 gap-y-2 px-4 py-3 sm:px-6">
        <a
          href="/home"
          class="flex items-center gap-2 font-black tracking-tight uppercase"
        >
          <span class="text-ink-950 grid size-8 place-items-center rounded-lg bg-olive-400">
            <Icon
              path={serverStack}
              class="size-4"
            />
          </span>
          MilSim Lab
        </a>
        <div class="order-last flex w-full gap-1 sm:order-none sm:w-auto">
          <a
            href="/home"
            aria-current={
              location.pathname === '/home' ||
              location.pathname.startsWith('/configs/')
                ? 'page'
                : undefined
            }
            class="nav-item"
          >
            Configs
          </a>
          <a
            href="/collections"
            aria-current={
              location.pathname.startsWith('/collections') ? 'page' : undefined
            }
            class="nav-item"
          >
            Collections
          </a>
          <a
            href="/profile"
            aria-current={location.pathname === '/profile' ? 'page' : undefined}
            class="nav-item"
          >
            Profile
          </a>
        </div>
        <button
          onClick={handleSignOut}
          type="button"
          class="ml-auto rounded-lg border border-white/25 px-3 py-2 text-sm font-medium hover:bg-white/10"
        >
          Sign out
        </button>
      </div>
    </nav>
  )
}
