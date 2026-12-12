import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, onSettled, Show } from 'solid-js'

import {
  createCheckoutSession,
  type PaidTier,
} from '../api/services/billing.service'

const ALLOWED_HOSTS: string[] = [] // ACTION REQUIRED: Add your allowed hosts before merging

function isSafeExternalUrl(url: string, allowedHosts: string[]): boolean {
  if (!url) return false
  try {
    const parsed = new URL(String(url).replace(/[\t\n\r]/g, ''))
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
    return allowedHosts.some(
      (h) => parsed.hostname === h || parsed.hostname.endsWith('.' + h),
    )
  } catch {
    return false
  }
}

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
      if (!isSafeExternalUrl(url, ALLOWED_HOSTS)) {
        setError('Could not start checkout.')
        return
      }
      window.location.href = url
    } catch (err) {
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
