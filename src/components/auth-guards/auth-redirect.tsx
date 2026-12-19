import { useNavigate } from '@solidjs/router'
import { onSettled } from 'solid-js'

export function AuthRedirect(props: { href: string }) {
  const navigate = useNavigate()
  onSettled(() => {
    navigate(props.href, { replace: true })
  })
  return null
}
