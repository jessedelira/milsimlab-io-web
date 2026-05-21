import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, Match, onMount, Switch } from 'solid-js'
import { Icon } from 'solid-heroicons'
import { check, xMark } from 'solid-heroicons/outline'

import { verifySession } from '../api/services/auth.service'
import { useAuth } from '../contexts/auth-context'

export function CheckoutDonePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const status = () => (params.status === 'cancel' ? 'cancel' : 'success')
  const [refreshing, setRefreshing] = createSignal(true)

  // On success, poll the session once or twice — the Stripe webhook usually
  // arrives within a second, but we add a tiny grace period so the next page
  // reflects the new plan.
  onMount(async () => {
    if (status() !== 'success') {
      setRefreshing(false)
      return
    }
    try {
      // First fetch
      let data = await verifySession()
      if (data.authenticated) setUser(data.user)

      // If still on free, give the webhook a moment and try again
      if (data.authenticated && data.user.subscriptionTier === 'free') {
        await new Promise((r) => setTimeout(r, 1500))
        data = await verifySession()
        if (data.authenticated) setUser(data.user)
      }
    } catch (err) {
      console.error('[checkout-done] session refresh failed', err)
    } finally {
      setRefreshing(false)
    }
  })

  return (
    <div class="flex min-h-screen items-center justify-center bg-white px-6">
      <div class="max-w-md text-center">
        <Switch>
          <Match when={status() === 'success'}>
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <Icon
                path={check}
                class="h-7 w-7"
              />
            </div>
            <h1 class="mt-6 text-2xl font-semibold text-gray-900">
              You're in.
            </h1>
            <p class="mt-2 text-sm text-gray-600">
              {refreshing()
                ? 'Activating your plan…'
                : "Subscription active. Welcome aboard."}
            </p>
            <button
              type="button"
              onClick={() => navigate('/home')}
              disabled={refreshing()}
              class="mt-6 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50"
            >
              Go to your configs
            </button>
          </Match>
          <Match when={status() === 'cancel'}>
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-gray-100 text-gray-500">
              <Icon
                path={xMark}
                class="h-7 w-7"
              />
            </div>
            <h1 class="mt-6 text-2xl font-semibold text-gray-900">
              Payment canceled
            </h1>
            <p class="mt-2 text-sm text-gray-600">
              No charge was made. You can pick a plan whenever you're ready.
            </p>
            <div class="mt-6 flex justify-center gap-3">
              <A
                href="/"
                class="rounded-full border border-gray-200 px-5 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Back to pricing
              </A>
              <A
                href="/home"
                class="rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                Continue on Free
              </A>
            </div>
          </Match>
        </Switch>
      </div>
    </div>
  )
}
