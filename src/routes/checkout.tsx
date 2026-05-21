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
    <div class="flex min-h-screen items-center justify-center bg-white px-6">
      <div class="text-center">
        <Show
          when={!error()}
          fallback={
            <>
              <h1 class="text-2xl font-semibold text-gray-900">
                Couldn't start checkout
              </h1>
              <p class="mt-2 text-sm text-gray-600">{error()}</p>
              <button
                type="button"
                onClick={() => navigate('/home')}
                class="mt-6 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white"
              >
                Back to home
              </button>
            </>
          }
        >
          <div class="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-gray-200 border-t-gray-900" />
          <p class="mt-4 text-sm text-gray-600">
            Redirecting to secure checkout…
          </p>
        </Show>
      </div>
    </div>
  )
}
