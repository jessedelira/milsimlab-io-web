import { useNavigate, useSearchParams } from '@solidjs/router'
import { createSignal } from 'solid-js'
import { createStore } from 'solid-js'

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
              href="/register"
              class="tac-label rounded-none bg-olive-600 px-4 py-2.5 text-white hover:bg-olive-500"
            >
              Create account
            </a>
          </nav>
        </div>
      </header>

      {/* Sign-in panel */}
      <main class="mx-auto flex max-w-md flex-col px-6 pt-16 pb-24">
        <div class="text-center">
          <h1 class="text-ink-900 text-4xl font-extrabold tracking-tight uppercase sm:text-5xl">
            Welcome back.
          </h1>
        </div>

        <form
          class="mt-10 space-y-6"
          onSubmit={handleSignInSubmit}
        >
          <ErrorLabel
            showErrorMessage={showErrorMessage()}
            handleCloseErrorMessage={handleCloseErrorMessage}
          />

          <div class="border-steel-200 space-y-3 rounded-none border bg-white p-6">
            <label
              class="tac-label text-steel-500 block"
              for="username"
            >
              Username
            </label>
            <input
              type="text"
              placeholder="yourcallsign"
              id="username"
              onInput={(e) => {
                const value = e.currentTarget.value
                setLoginForm((draft) => {
                  draft.username = value
                })
              }}
              class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white px-4 py-3 focus:outline-none"
              required
            />

            <label
              class="tac-label text-steel-500 block pt-2"
              for="password"
            >
              Password
            </label>
            <PeekPasswordInput
              id="password"
              placeholder="••••••••"
              setPassword={(value) =>
                setLoginForm((draft) => {
                  draft.password = value
                })
              }
              isRequired
            />
          </div>

          <button
            class="bg-ink-900 hover:bg-ink-800 w-full rounded-none px-6 py-3 text-base font-bold tracking-tight text-white uppercase"
            type="submit"
          >
            Sign in
          </button>

          <p class="text-steel-500 text-center text-sm">
            Don't have an account?{' '}
            <a
              href={
                typeof params.next === 'string'
                  ? `/register?next=${encodeURIComponent(params.next)}`
                  : '/register'
              }
              class="font-medium text-olive-600 hover:underline"
            >
              Create one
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
  )
}
