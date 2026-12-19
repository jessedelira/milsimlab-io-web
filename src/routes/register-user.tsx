import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal, Show } from 'solid-js'
import { createStore } from 'solid-js'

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
      <div class="bg-steel-50 text-ink-900 min-h-screen">
        {/* Top nav */}
        <header class="border-ink-800 bg-ink-950 text-steel-100 border-b">
          <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
            <a
              href="/"
              class="text-base font-black tracking-tight text-white uppercase"
            >
              MilSim Lab
            </a>
            <nav class="flex items-center gap-1">
              <a
                href="/login"
                class="tac-label text-steel-300 rounded-none px-4 py-2 hover:text-white"
              >
                Sign in
              </a>
            </nav>
          </div>
        </header>

        {/* Register panel */}
        <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
          <div class="text-center">
            <h1 class="text-ink-900 text-4xl font-extrabold tracking-tight uppercase sm:text-5xl">
              Get started.
            </h1>
            <p class="text-steel-600 mt-3 text-base">
              Build and manage your Reforger server configs.
            </p>
          </div>

          <form
            class="mt-10 space-y-6"
            onSubmit={handleSubmit}
          >
            <div class="border-steel-200 space-y-3 rounded-none border bg-white p-6">
              <label
                class="tac-label text-steel-500 block"
                for="username"
              >
                Username
              </label>
              <input
                type="text"
                onInput={(e) => {
                  const value = e.currentTarget.value
                  setRegisterUserForm((draft) => {
                    draft.username = value
                  })
                }}
                placeholder="yourcallsign"
                id="username"
                class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white px-4 py-3 focus:outline-none"
                required
              />

              <label
                class="tac-label text-steel-500 block pt-2"
                for="email"
              >
                Email
              </label>
              <input
                type="email"
                onInput={(e) => {
                  const value = e.currentTarget.value
                  setRegisterUserForm((draft) => {
                    draft.email = value
                  })
                }}
                placeholder="you@example.com"
                id="email"
                autocomplete="email"
                class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white px-4 py-3 focus:outline-none"
                required
              />

              <label
                class="tac-label text-steel-500 block pt-2"
                for="password"
              >
                Password
                <span class="text-steel-400 ml-1 normal-case">
                  (8+ characters)
                </span>
              </label>
              <PeekPasswordInput
                id="password"
                placeholder="••••••••"
                minLength={8}
                isRequired={true}
                setPassword={(value) =>
                  setRegisterUserForm((draft) => {
                    draft.password = value
                  })
                }
              />
            </div>

            <button
              class="w-full rounded-none bg-olive-600 px-6 py-3 text-base font-bold tracking-tight text-white uppercase hover:bg-olive-700"
              type="submit"
            >
              Create account
            </button>

            <p class="text-steel-500 text-center text-sm">
              Already have an account?{' '}
              <a
                href={
                  typeof params.next === 'string'
                    ? `/login?next=${encodeURIComponent(params.next)}`
                    : '/login'
                }
                class="font-medium text-olive-600 hover:underline"
              >
                Sign in
              </a>
            </p>
          </form>
        </main>

        {/* Footer */}
        <footer class="border-steel-200 border-t">
          <div class="text-steel-500 mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-8 text-sm sm:flex-row">
            <div class="flex items-center gap-2">
              <span class="text-steel-700 font-medium">MilSim Lab</span>
              <span class="text-steel-400">·</span>
              <span>Not affiliated with Bohemia Interactive.</span>
            </div>
            <a
              href="/"
              class="hover:text-ink-900"
            >
              Back to home
            </a>
          </div>
        </footer>
      </div>
    </Show>
  )
}
