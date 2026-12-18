import { useNavigate } from '@solidjs/router'
import {
  createEffect,
  createSignal,
  onCleanup,
  onSettled,
  Show,
} from 'solid-js'

import {
  logout,
  resendVerification,
  verifyEmail,
} from '../api/services/auth.service'
import { useAuth } from '../contexts/auth-context'

const COOLDOWN_SECONDS = 60

export function VerifyEmailPage() {
  const { user, setUser } = useAuth()
  const navigate = useNavigate()
  const [code, setCode] = createSignal('')
  const [error, setError] = createSignal<string | undefined>()
  const [submitting, setSubmitting] = createSignal(false)
  const [resending, setResending] = createSignal(false)
  const [cooldown, setCooldown] = createSignal(COOLDOWN_SECONDS)
  const [resentNotice, setResentNotice] = createSignal(false)

  // Start cooldown immediately since registration just sent a code.
  let timer: ReturnType<typeof setInterval> | undefined
  onSettled(() => {
    timer = setInterval(() => {
      setCooldown((s) => (s > 0 ? s - 1 : 0))
    }, 1000)
  })
  onCleanup(() => {
    if (timer) clearInterval(timer)
  })

  async function handleSubmit(e: SubmitEvent) {
    e.preventDefault()
    if (code().length !== 6) {
      setError('Enter all 6 digits.')
      return
    }
    setError(undefined)
    setSubmitting(true)
    try {
      const data = await verifyEmail(code())
      setUser(data.user)
      navigate('/home')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Verification failed.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleResend() {
    if (cooldown() > 0 || resending()) return
    setResending(true)
    setError(undefined)
    try {
      await resendVerification()
      setCooldown(COOLDOWN_SECONDS)
      setResentNotice(true)
      setTimeout(() => setResentNotice(false), 3000)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resend failed.')
    } finally {
      setResending(false)
    }
  }

  async function handleSignOut() {
    await logout()
    setUser(undefined)
    navigate('/login')
  }

  // If user is already verified somehow, send them home.
  createEffect(
    () => user()?.emailVerifiedAt,
    (verified) => {
      if (verified) navigate('/home', { replace: true })
    },
  )

  return (
    <div class="bg-steel-50 text-ink-900 min-h-screen">
      <header class="border-ink-800 bg-ink-950 text-steel-100 border-b">
        <div class="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <a
            href="/home"
            class="text-base font-black tracking-tight text-white uppercase"
          >
            MilSimLab
          </a>
        </div>
      </header>

      <main class="mx-auto flex max-w-md flex-col px-6 pt-12 pb-24">
        <div class="text-center">
          <div class="tac-label border-steel-300 text-steel-600 mb-6 inline-flex items-center border bg-white px-3 py-1.5">
            Verify your email
          </div>
          <h1 class="text-ink-900 text-4xl font-extrabold tracking-tight uppercase sm:text-5xl">
            Check your inbox.
          </h1>
          <p class="text-steel-600 mt-3 text-base">
            We sent a 6-digit code to{' '}
            <span class="text-ink-900 font-medium">{user()?.email}</span>. Enter
            it below to confirm your address.
          </p>
        </div>

        <form
          class="mt-10 space-y-4"
          onSubmit={handleSubmit}
        >
          <div class="border-steel-200 rounded-none border bg-white p-6">
            <label
              class="tac-label text-steel-500 block"
              for="code"
            >
              Verification code
            </label>
            <input
              id="code"
              type="text"
              inputmode="numeric"
              autocomplete="one-time-code"
              maxlength={6}
              value={code()}
              onInput={(e) => {
                const next = e.currentTarget.value
                  .replace(/\D/g, '')
                  .slice(0, 6)
                setCode(next)
                if (error()) setError(undefined)
              }}
              class="border-steel-300 bg-steel-50 text-ink-900 focus:border-ink-900 mt-2 w-full rounded-none border px-4 py-3 text-center font-mono text-2xl tracking-[0.5em] focus:bg-white focus:outline-none"
              placeholder="000000"
              autofocus
            />
            <Show when={error()}>
              <p class="tac-label mt-3 flex items-start gap-1.5 text-red-600">
                <span aria-hidden="true">⚠</span>
                <span>{error()}</span>
              </p>
            </Show>
          </div>

          <button
            class="bg-ink-900 hover:bg-ink-800 w-full rounded-none px-6 py-3 text-base font-bold tracking-tight text-white uppercase disabled:cursor-not-allowed disabled:opacity-50"
            type="submit"
            disabled={submitting() || code().length !== 6}
          >
            {submitting() ? 'Verifying…' : 'Verify email'}
          </button>

          <div class="text-steel-500 text-center text-sm">
            <Show
              when={cooldown() > 0}
              fallback={
                <button
                  type="button"
                  onClick={handleResend}
                  disabled={resending()}
                  class="font-medium text-olive-600 hover:underline disabled:opacity-50"
                >
                  {resending() ? 'Sending…' : 'Resend code'}
                </button>
              }
            >
              Didn't get it? Resend in{' '}
              <span class="text-ink-900 font-mono">
                0:{cooldown().toString().padStart(2, '0')}
              </span>
            </Show>
            <Show when={resentNotice()}>
              <span class="ml-2 font-medium text-olive-600">✓ Sent</span>
            </Show>
          </div>
        </form>

        <p class="text-steel-500 mt-10 text-center text-xs">
          Wrong email?{' '}
          <button
            type="button"
            onClick={() => void handleSignOut()}
            class="font-medium text-olive-600 hover:underline"
          >
            Sign out and start over
          </button>
        </p>
      </main>
    </div>
  )
}
