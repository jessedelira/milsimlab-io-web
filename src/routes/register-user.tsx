import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, Show } from 'solid-js'
import { createStore } from 'solid-js/store'

import { login, registerUser } from '../api/services/auth.service'
import { AccountCreatedModal } from '../components/modal/account-created-modal'
import { PeekPasswordInput } from '../components/register-login/peek-password-input'
import { useAuth } from '../contexts/auth-context'
import { delay } from '../utils/delay'

export interface RegisterUserFormState {
  username: string
  email: string
  password: string
}

export function RegisterUserPage() {
  const [showModal, setShowModal] = createSignal(false)
  const [registerUserForm, setRegisterUserForm] =
    createStore<RegisterUserFormState>({
      username: '',
      email: '',
      password: '',
    })

  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { setUser } = useAuth()

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    await registerUser(registerUserForm)
    setShowModal(true)

    await delay(2500)
    const data = await login({
      username: registerUserForm.username,
      password: registerUserForm.password,
    })

    if (data.user) {
      setUser(data.user)
      // If the user clicked a paid-tier CTA, send them straight to checkout
      // and let the verify-email banner nag from /home later. Otherwise the
      // default flow is verify-then-home.
      const nextRaw = params.next
      const next = typeof nextRaw === 'string' ? nextRaw : undefined
      navigate(next ?? '/verify-email')
    }
  }

  return (
    <Show
      when={!showModal()}
      fallback={<AccountCreatedModal />}
    >
      <div class="min-h-screen bg-steel-50 text-ink-900">
        {/* Top nav */}
        <header class="border-b border-ink-800 bg-ink-950 text-steel-100">
          <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <A
              href="/"
              class="text-base font-black tracking-tight text-white uppercase"
            >
              MilSim Lab
            </A>
            <nav class="flex items-center gap-1">
              <A
                href="/login"
                class="tac-label rounded-none px-4 py-2 text-steel-300 hover:text-white"
              >
                Sign in
              </A>
            </nav>
          </div>
        </header>

        {/* Register panel */}
        <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
          <div class="text-center">
            <div class="tac-label mb-6 inline-flex items-center border border-steel-300 bg-white px-3 py-1.5 text-steel-600">
              Create your account
            </div>
            <h1 class="text-4xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-5xl">
              Get started.
            </h1>
            <p class="mt-3 text-base text-steel-600">
              Build and manage your Reforger server configs.
            </p>
          </div>

          <form
            class="mt-10 space-y-6"
            onSubmit={handleSubmit}
          >
            <div class="space-y-3 rounded-none border border-steel-200 bg-white p-6">
              <label
                class="tac-label block text-steel-500"
                for="username"
              >
                Username
              </label>
              <input
                type="text"
                onInput={(e) => {
                  setRegisterUserForm((prev) => ({
                    ...prev,
                    username: e.target.value,
                  }))
                }}
                placeholder="yourcallsign"
                id="username"
                class="w-full rounded-none border border-steel-300 bg-white px-4 py-3 text-ink-900 placeholder-steel-400 focus:border-ink-900 focus:outline-none"
                required
              />

              <label
                class="tac-label block pt-2 text-steel-500"
                for="email"
              >
                Email
              </label>
              <input
                type="email"
                onInput={(e) => {
                  setRegisterUserForm((prev) => ({
                    ...prev,
                    email: e.target.value,
                  }))
                }}
                placeholder="you@example.com"
                id="email"
                autocomplete="email"
                class="w-full rounded-none border border-steel-300 bg-white px-4 py-3 text-ink-900 placeholder-steel-400 focus:border-ink-900 focus:outline-none"
                required
              />

              <label
                class="tac-label block pt-2 text-steel-500"
                for="password"
              >
                Password
                <span class="ml-1 text-steel-400 normal-case">
                  (8+ characters)
                </span>
              </label>
              <PeekPasswordInput
                id="password"
                placeholder="••••••••"
                minLength={8}
                isRequired={true}
                setPassword={setRegisterUserForm}
              />
            </div>

            <button
              class="w-full rounded-none bg-olive-600 px-6 py-3 text-base font-bold tracking-tight text-white uppercase hover:bg-olive-700"
              type="submit"
            >
              Create account
            </button>

            <p class="text-center text-sm text-steel-500">
              Already have an account?{' '}
              <A
                href={
                  typeof params.next === 'string'
                    ? `/login?next=${encodeURIComponent(params.next)}`
                    : '/login'
                }
                class="font-medium text-olive-600 hover:underline"
              >
                Sign in
              </A>
            </p>
          </form>
        </main>

        {/* Footer */}
        <footer class="border-t border-steel-200">
          <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-steel-500 sm:flex-row">
            <div class="flex items-center gap-2">
              <span class="font-medium text-steel-700">MilSim Lab</span>
              <span class="text-steel-400">·</span>
              <span>Not affiliated with Bohemia Interactive.</span>
            </div>
            <A
              href="/"
              class="hover:text-ink-900"
            >
              Back to home
            </A>
          </div>
        </footer>
      </div>
    </Show>
  )
}
