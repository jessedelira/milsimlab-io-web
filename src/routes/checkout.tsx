import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, onSettled, Show } from 'solid-js'

import {
  createCheckoutSession,
  type PaidTier,
} from '../api/services/billing.service'

export function CheckoutPage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [error, setError] = createSignal<string | undefined>()

  onSettled(() => {
    const raw = params.tier
    const tier: PaidTier | undefined = raw === 'pro' ? raw : undefined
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
    <div class="bg-steel-50 text-ink-900 flex min-h-[90svh] items-center justify-center px-6 py-10">
      <div class="panel w-full max-w-md p-6 text-center sm:p-10">
        <Show
          when={!error()}
          fallback={
            <>
              <h1 class="text-ink-900 text-2xl font-extrabold tracking-tight">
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
          <div class="border-steel-200 mx-auto h-10 w-10 animate-spin rounded-full border-2 border-t-olive-600" />
          <p class="tac-label text-steel-500 mt-4">
            Redirecting to secure checkout…
          </p>
        </Show>
      </div>
    </div>
  )
}
