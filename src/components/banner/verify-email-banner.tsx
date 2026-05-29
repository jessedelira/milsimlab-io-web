import { A } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import { envelope } from 'solid-heroicons/outline'
import { createSignal, Show } from 'solid-js'

import { resendVerification } from '../../api/services/auth.service'

export function VerifyEmailBanner(props: { email: string }) {
  const [resending, setResending] = createSignal(false)
  const [resentNotice, setResentNotice] = createSignal<string | undefined>()

  async function handleResend() {
    if (resending()) return
    setResending(true)
    setResentNotice(undefined)
    try {
      await resendVerification()
      setResentNotice('Sent! Check your inbox.')
    } catch (err) {
      setResentNotice(err instanceof Error ? err.message : 'Resend failed.')
    } finally {
      setResending(false)
      setTimeout(() => setResentNotice(undefined), 4000)
    }
  }

  return (
    <div class="flex flex-col items-start justify-between gap-3 border border-steel-200 border-l-2 border-l-olive-600 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center bg-steel-100 text-steel-600">
          <Icon
            path={envelope}
            class="h-5 w-5"
          />
        </div>
        <div class="text-sm">
          <p class="tac-label text-olive-600">Action required</p>
          <p class="mt-1.5 font-semibold text-ink-900">Verify your email.</p>
          <p class="mt-0.5 text-steel-600">
            Confirm{' '}
            <span class="font-mono text-ink-900">{props.email}</span> to start
            saving configs.{' '}
            <Show when={resentNotice()}>
              <span class="ml-1 font-mono text-olive-700">
                {resentNotice()}
              </span>
            </Show>
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2 sm:shrink-0">
        <button
          type="button"
          onClick={() => void handleResend()}
          disabled={resending()}
          class="border border-steel-300 bg-white px-3 py-1.5 text-xs font-medium text-steel-700 transition-colors hover:bg-steel-100 disabled:opacity-50"
        >
          {resending() ? 'Sending…' : 'Resend code'}
        </button>
        <A
          href="/verify-email"
          class="bg-ink-900 px-3 py-1.5 text-xs font-medium text-white transition-colors hover:bg-ink-800"
        >
          Enter code
        </A>
      </div>
    </div>
  )
}
