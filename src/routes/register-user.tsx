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
      <div class="min-h-screen bg-white">
        {/* Top nav */}
        <header class="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
          <A
            href="/"
            class="text-lg font-semibold tracking-tight text-gray-900"
          >
            MilSim Lab
          </A>
          <nav class="flex items-center gap-2">
            <A
              href="/login"
              class="rounded-full px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              Sign in
            </A>
          </nav>
        </header>

        {/* Register panel */}
        <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
          <div class="text-center">
            <div class="mb-6 inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
              Create your account
            </div>
            <h1 class="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
              Get started.
            </h1>
            <p class="mt-3 text-base text-gray-600">
              Build your first Reforger config in minutes.
            </p>
          </div>

          <form
            class="mt-10 space-y-6"
            onSubmit={handleSubmit}
          >
            <div class="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
              <label
                class="block text-xs font-medium text-gray-500"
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
                class="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none"
                required
              />

              <label
                class="block pt-2 text-xs font-medium text-gray-500"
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
                class="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none"
                required
              />

              <label
                class="block pt-2 text-xs font-medium text-gray-500"
                for="password"
              >
                Password
                <span class="ml-1 font-normal text-gray-400">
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
              class="w-full rounded-full bg-gray-900 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-gray-800"
              type="submit"
            >
              Create account
            </button>

            <p class="text-center text-sm text-gray-500">
              Already have an account?{' '}
              <A
                href={
                  typeof params.next === 'string'
                    ? `/login?next=${encodeURIComponent(params.next)}`
                    : '/login'
                }
                class="font-medium text-gray-900 hover:underline"
              >
                Sign in
              </A>
            </p>
          </form>
        </main>

        {/* Footer */}
        <footer class="border-t border-gray-100">
          <div class="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm text-gray-500 sm:flex-row">
            <div class="flex items-center gap-2">
              <span class="font-medium text-gray-700">MilSim Lab</span>
              <span class="text-gray-400">·</span>
              <span>Not affiliated with Bohemia Interactive.</span>
            </div>
            <A
              href="/"
              class="hover:text-gray-900"
            >
              Back to home
            </A>
          </div>
        </footer>
      </div>
    </Show>
  )
}
