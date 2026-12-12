import type { ParentProps } from 'solid-js'
import { Show } from 'solid-js'

import { useAuth } from '../../contexts/auth-context'
import { FullScreenLoadingSpinner } from '../fullscreen-loading-spinner'
import { AuthRedirect } from './auth-redirect'

/**
 * Public Route Workflow:
 * - If a user is authenticated and goes to a public route then they will be routed home then be able to see children
 * - If a user is not authenticated and goes to a public route they will be able to see the childen
 */
export function PublicOnly(props: ParentProps) {
  const { user, isUserLoading } = useAuth()

  return (
    <Show
      when={!isUserLoading()}
      fallback={<FullScreenLoadingSpinner />}
    >
      <Show
        when={!user()}
        fallback={<AuthRedirect href="/home" />}
      >
        {props.children}
      </Show>
    </Show>
  )
}
