import { Show, type ParentProps } from 'solid-js'

import { useAuth } from '../../contexts/auth-context'
import { NavigationBar } from '../nav/navigation-bar'

export function Layout(props: ParentProps) {
  const { user, isUserLoading } = useAuth()

  return (
    <div class="flex min-h-screen flex-col">
      {/* Top navbar - only shown to authenticated users */}
      <Show when={user() && !isUserLoading()}>
        <NavigationBar />
      </Show>

      {/* Main content area */}
      <main class="flex-1">{props.children}</main>
    </div>
  )
}
