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
              href="/register"
              class="tac-label rounded-none bg-olive-600 px-4 py-2.5 text-white hover:bg-olive-500"
            >
              Create account
            </A>
          </nav>
        </div>
      </header>

      {/* Sign-in panel */}
      <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
        <div class="text-center">
          <div class="tac-label mb-6 inline-flex items-center border border-steel-300 bg-white px-3 py-1.5 text-steel-600">
            Sign in to MilSim Lab
          </div>
          <h1 class="text-4xl font-extrabold tracking-tight text-ink-900 uppercase sm:text-5xl">
            Welcome back.
          </h1>
          <p class="mt-3 text-base text-steel-600">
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

          <div class="space-y-3 rounded-none border border-steel-200 bg-white p-6">
            <label
              class="tac-label block text-steel-500"
              for="username"
            >
              Username
            </label>
            <input
              type="text"
              placeholder="yourcallsign"
              id="username"
              onInput={(e) => setLoginForm('username', e.currentTarget.value)}
              class="w-full rounded-none border border-steel-300 bg-white px-4 py-3 text-ink-900 placeholder-steel-400 focus:border-ink-900 focus:outline-none"
              required
            />

            <label
              class="tac-label block pt-2 text-steel-500"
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
            class="w-full rounded-none bg-ink-900 px-6 py-3 text-base font-bold tracking-tight text-white uppercase hover:bg-ink-800"
            type="submit"
          >
            Sign in
          </button>

          <p class="text-center text-sm text-steel-500">
            Don't have an account?{' '}
            <A
              href={
                typeof params.next === 'string'
                  ? `/register?next=${encodeURIComponent(params.next)}`
                  : '/register'
              }
              class="font-medium text-olive-600 hover:underline"
            >
              Create one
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
  )
}
