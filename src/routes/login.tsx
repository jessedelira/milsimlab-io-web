import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal } from 'solid-js'
import { createStore } from 'solid-js/store'

import { login } from '../api/services/auth.service'
import { ErrorLabel } from '../components/error-label/error-label'
import { PeekPasswordInput } from '../components/register-login/peek-password-input'
import { useAuth } from '../contexts/auth-context'

export interface LoginForm {
  username: string
  password: string
}

export function LoginPage() {
  const [showErrorMessage, setShowErrorMessage] = createSignal(false)
  const [loginForm, setLoginForm] = createStore<LoginForm>({
    username: '',
    password: '',
  })
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const { setUser } = useAuth()

  async function handleSignInSubmit(e: SubmitEvent) {
    e.preventDefault()
    /**
     * Try/Catch required if you get an error, which you will get a 401 if you do not have valid credentials for example. If you do not have a try catch here then if you have incorrect credentials then the error message will not appear.
     */
    try {
      const data = await login(loginForm)

      if (data.user) {
        setUser(data.user)
        const nextRaw = params.next
        const next = typeof nextRaw === 'string' ? nextRaw : undefined
        navigate(next ?? '/home')
      }
    } catch {
      setShowErrorMessage(true)
    }
  }

  function handleCloseErrorMessage() {
    setShowErrorMessage(false)
  }

  return (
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
            href="/register"
            class="rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Create account
          </A>
        </nav>
      </header>

      {/* Sign-in panel */}
      <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
        <div class="text-center">
          <div class="mb-6 inline-flex items-center rounded-full border border-gray-200 bg-gray-50 px-3 py-1 text-xs font-medium text-gray-600">
            Sign in to MilSim Lab
          </div>
          <h1 class="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl">
            Welcome back.
          </h1>
          <p class="mt-3 text-base text-gray-600">
            Pick up where you left off — your configs are waiting.
          </p>
        </div>

        <form
          class="mt-10 space-y-6"
          onSubmit={handleSignInSubmit}
        >
          <ErrorLabel
            showErrorMessage={showErrorMessage()}
            handleCloseErrorMessage={handleCloseErrorMessage}
          />

          <div class="space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <label
              class="block text-xs font-medium text-gray-500"
              for="username"
            >
              Username
            </label>
            <input
              type="text"
              placeholder="yourcallsign"
              id="username"
              onInput={(e) => setLoginForm('username', e.currentTarget.value)}
              class="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none"
              required
            />

            <label
              class="block pt-2 text-xs font-medium text-gray-500"
              for="password"
            >
              Password
            </label>
            <PeekPasswordInput
              id="password"
              placeholder="••••••••"
              setPassword={setLoginForm}
              isRequired
            />
          </div>

          <button
            class="w-full rounded-full bg-gray-900 px-6 py-3 text-base font-medium text-white shadow-sm hover:bg-gray-800"
            type="submit"
          >
            Sign in
          </button>

          <p class="text-center text-sm text-gray-500">
            Don't have an account?{' '}
            <A
              href={
                typeof params.next === 'string'
                  ? `/register?next=${encodeURIComponent(params.next)}`
                  : '/register'
              }
              class="font-medium text-gray-900 hover:underline"
            >
              Create one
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
  )
}
