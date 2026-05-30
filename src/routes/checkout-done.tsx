import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, Match, onMount, Switch } from 'solid-js'
import { Icon } from 'solid-heroicons'
import { check, xMark } from 'solid-heroicons/outline'

import { verifySession } from '../api/services/auth.service'
import { useAuth } from '../contexts/auth-context'
import { hasActiveSubscription } from '../utils/access'

export function CheckoutDonePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const status = () => (params.status === 'cancel' ? 'cancel' : 'success')
  const [refreshing, setRefreshing] = createSignal(true)

  // On success, poll the session once or twice, the Stripe webhook usually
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

      // If the subscription isn't active yet, give the webhook a moment and
      // try again.
      if (data.authenticated && !hasActiveSubscription(data.user)) {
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
    <div class="flex min-h-screen items-center justify-center bg-steel-50 px-6 text-ink-900">
      <div class="max-w-md text-center">
        <Switch>
          <Match when={status() === 'success'}>
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-none border border-olive-600 bg-olive-100 text-olive-700">
              <Icon
                path={check}
                class="h-7 w-7"
              />
            </div>
            <h1 class="mt-6 text-2xl font-extrabold tracking-tight text-ink-900 uppercase">
              You're in.
            </h1>
            <p class="mt-2 text-sm text-steel-600">
              {refreshing()
                ? 'Activating your plan…'
                : 'Subscription active. Welcome aboard.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/home')}
              disabled={refreshing()}
              class="mt-6 rounded-none bg-ink-900 px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase hover:bg-ink-800 disabled:opacity-50"
            >
              Go to your configs
            </button>
          </Match>
          <Match when={status() === 'cancel'}>
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-none border border-steel-300 bg-steel-100 text-steel-500">
              <Icon
                path={xMark}
                class="h-7 w-7"
              />
            </div>
            <h1 class="mt-6 text-2xl font-extrabold tracking-tight text-ink-900 uppercase">
              Payment canceled
            </h1>
            <p class="mt-2 text-sm text-steel-600">
              No charge was made. You can pick a plan whenever you're ready.
            </p>
            <div class="mt-6 flex justify-center gap-3">
              <A
                href="/"
                class="rounded-none border border-steel-300 bg-white px-5 py-2.5 text-sm font-bold tracking-tight text-steel-700 uppercase hover:bg-steel-100"
              >
                Back to pricing
              </A>
              <A
                href="/home"
                class="rounded-none bg-ink-900 px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase hover:bg-ink-800"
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
