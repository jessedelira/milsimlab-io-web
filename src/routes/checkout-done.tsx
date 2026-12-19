import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, Match, onSettled, Switch } from 'solid-js'

import { verifySession } from '../api/services/auth.service'
import { Icon, check, xMark } from '../components/icon'
import { useAuth } from '../contexts/auth-context'
import { isSupporter } from '../utils/access'

export function CheckoutDonePage() {
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const { setUser } = useAuth()
  const status = () => (params.status === 'cancel' ? 'cancel' : 'success')
  const [refreshing, setRefreshing] = createSignal(true)

  // On success, poll the session once or twice, the Stripe webhook usually
  // arrives within a second, but we add a tiny grace period so the next page
  // reflects the new plan.
  onSettled(() => {
    if (status() !== 'success') {
      setRefreshing(false)
      return
    }
    void refreshSession()
  })

  async function refreshSession() {
    try {
      // First fetch
      let data = await verifySession()
      if (data.authenticated) setUser(data.user)

      // If the subscription isn't active yet, give the webhook a moment and
      // try again.
      if (data.authenticated && !isSupporter(data.user)) {
        await new Promise((r) => setTimeout(r, 1500))
        data = await verifySession()
        if (data.authenticated) setUser(data.user)
      }
    } catch (err) {
      console.error('[checkout-done] session refresh failed', err)
    } finally {
      setRefreshing(false)
    }
  }

  return (
    <div class="bg-steel-50 text-ink-900 flex min-h-screen items-center justify-center px-6">
      <div class="max-w-md text-center">
        <Switch>
          <Match when={status() === 'success'}>
            <div class="mx-auto flex h-14 w-14 items-center justify-center rounded-none bg-olive-100 text-olive-700">
              <Icon
                path={check}
                class="h-7 w-7"
              />
            </div>
            <h1 class="text-ink-900 mt-6 text-2xl font-extrabold tracking-tight uppercase">
              You're a Supporter.
            </h1>
            <p class="text-steel-600 mt-2 text-sm">
              {refreshing()
                ? 'Activating your badge…'
                : 'Thank you! Your $10/year Supporter badge is active. Manage or cancel anytime from your profile.'}
            </p>
            <button
              type="button"
              onClick={() => navigate('/home')}
              disabled={refreshing()}
              class="bg-ink-900 hover:bg-ink-800 mt-6 rounded-none px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase disabled:opacity-50"
            >
              Go to your configs
            </button>
          </Match>
          <Match when={status() === 'cancel'}>
            <div class="bg-steel-100 text-steel-500 mx-auto flex h-14 w-14 items-center justify-center rounded-none">
              <Icon
                path={xMark}
                class="h-7 w-7"
              />
            </div>
            <h1 class="text-ink-900 mt-6 text-2xl font-extrabold tracking-tight uppercase">
              Payment canceled
            </h1>
            <p class="text-steel-600 mt-2 text-sm">
              No charge was made. You can become a Supporter whenever you're
              ready.
            </p>
            <div class="mt-6 flex justify-center gap-3">
              <a
                href="/"
                class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-5 py-2.5 text-sm font-bold tracking-tight uppercase"
              >
                Back to home
              </a>
              <a
                href="/home"
                class="bg-ink-900 hover:bg-ink-800 rounded-none px-5 py-2.5 text-sm font-bold tracking-tight text-white uppercase"
              >
                Keep using the app
              </a>
            </div>
          </Match>
        </Switch>
      </div>
    </div>
  )
}
