import { Show, type ParentProps } from 'solid-js'

import { useAuth } from '../../contexts/auth-context'
import { NavigationBar } from '../nav/navigation-bar'

export function Layout(props: ParentProps) {
  const { user, isUserLoading } = useAuth()

  return (
    <div class="flex min-h-screen flex-col">
      {/* Thin tactical accent rule along the very top edge. */}
      <div class="h-0.5 w-full bg-ink-900" />

      {/* Top navbar - only shown to authenticated users */}
      <Show when={user() && !isUserLoading()}>
        <NavigationBar />
      </Show>

      {/* Main content area */}
      <main class="flex-1">{props.children}</main>
    </div>
  )
}
