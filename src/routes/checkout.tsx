import { useNavigate, useSearchParams } from '@solidjs/router'
import { isAxiosError } from 'axios'
import { createSignal, onMount, Show } from 'solid-js'

import {
  createCheckoutSession,
  createSupporterCheckoutSession,
} from '../api/services/billing.service'

export function CheckoutPage() {
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [error, setError] = createSignal<string | undefined>()

  onMount(() => {
    void start()
  })

  async function start() {
    try {
      const url =
        params.plan === 'supporter'
          ? await createSupporterCheckoutSession()
          : await createCheckoutSession()
      window.location.href = url
    } catch (err) {
      // Not signed in — send them to login; checkout needs an account.
      if (isAxiosError(err) && err.response?.status === 401) {
        navigate('/login')
        return
      }
      setError(err instanceof Error ? err.message : 'Could not start checkout.')
    }
  }

  return (
    <div class="bg-steel-50 text-ink-900 flex min-h-screen items-center justify-center px-6">
      <div class="text-center">
        <Show
          when={!error()}
          fallback={
            <>
              <h1 class="text-ink-900 text-2xl font-extrabold tracking-tight uppercase">
                Couldn't start checkout
              </h1>
              <p class="text-steel-600 mt-2 text-sm">{error()}</p>
              <button
                type="button"
                onClick={() => navigate('/home')}
                class="bg-ink-900 hover:bg-ink-800 mt-6 rounded-none px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase"
              >
                Back to home
              </button>
            </>
          }
        >
          <div class="border-steel-200 mx-auto h-10 w-10 animate-spin border-2 border-t-olive-600" />
          <p class="tac-label text-steel-500 mt-4">
            Redirecting to secure checkout…
          </p>
        </Show>
      </div>
    </div>
  )
}
