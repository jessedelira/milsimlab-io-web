import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, onMount, Show } from 'solid-js'

import {
  createCheckoutSession,
  type PaidTier,
} from '../api/services/billing.service'

export function CheckoutPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = createSignal<string | undefined>()

  onMount(() => {
    const raw = params.tier
    const tier: PaidTier | undefined =
      raw === 'pro' ? raw : undefined
    if (!tier) {
      setError('No plan selected.')
      return
    }
    void start(tier)
  })

  async function start(tier: PaidTier) {
    try {
      const url = await createCheckoutSession(tier)
      window.location.href = url
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start checkout.')
    }
  }

  return (
    <div class="flex min-h-screen items-center justify-center bg-steel-50 px-6 text-ink-900">
      <div class="text-center">
        <Show
          when={!error()}
          fallback={
            <>
              <h1 class="text-2xl font-extrabold tracking-tight text-ink-900 uppercase">
                Couldn't start checkout
              </h1>
              <p class="mt-2 text-sm text-steel-600">{error()}</p>
              <button
                type="button"
                onClick={() => navigate('/home')}
                class="mt-6 rounded-none bg-ink-900 px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase hover:bg-ink-800"
              >
                Back to home
              </button>
            </>
          }
        >
          <div class="mx-auto h-10 w-10 animate-spin border-2 border-steel-200 border-t-olive-600" />
          <p class="tac-label mt-4 text-steel-500">
            Redirecting to secure checkout…
          </p>
        </Show>
      </div>
    </div>
  )
}
