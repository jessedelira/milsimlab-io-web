import { Navigate } from '@solidjs/router'
import type { ParentProps } from 'solid-js'
import { Show } from 'solid-js'

import { useAuth } from '../../contexts/auth-context'
import { FullScreenLoadingSpinner } from '../fullscreen-loading-spinner'

/**
 * Protected Route Workflow:
 * - If a user is authenticated and goes to a protected route then they will be able to see children
 * - If a user is not authenticated and goes to a private route they will be routed to the /login page
 */
export function Protected(props: ParentProps) {
  const { user, isUserLoading } = useAuth()

  return (
    <Show
      when={!isUserLoading()}
      fallback={<FullScreenLoadingSpinner />}
    >
      <Show
        when={user()}
        fallback={<Navigate href="/login" />}
      >
        {props.children}
      </Show>
    </Show>
  )
}
