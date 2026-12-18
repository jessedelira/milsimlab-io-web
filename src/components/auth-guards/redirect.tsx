import { useNavigate } from '@solidjs/router'
import { createEffect } from 'solid-js'

/**
 * Router 2 removed the `<Navigate>` component. A redirect is a navigation
 * performed once, when the guard decides the current visitor does not belong
 * on this route.
 */
export function Redirect(props: { href: string }) {
  const navigate = useNavigate()

  createEffect(
    () => props.href,
    (href) => {
      navigate(href, { replace: true })
    },
  )

  return null
}
