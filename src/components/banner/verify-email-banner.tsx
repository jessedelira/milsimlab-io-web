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
    <div class="border-steel-200 flex flex-col items-start justify-between gap-3 rounded-md border border-l-2 border-l-olive-600 bg-white px-5 py-4 sm:flex-row sm:items-center">
      <div class="flex items-start gap-3">
        <div class="bg-steel-100 text-steel-600 flex h-9 w-9 shrink-0 items-center justify-center rounded-md">
          <Icon
            path={envelope}
            class="h-5 w-5"
          />
        </div>
        <div class="text-sm">
          <p class="tac-label text-olive-600">Action required</p>
          <p class="text-ink-900 mt-1.5 font-semibold">Verify your email.</p>
          <p class="text-steel-600 mt-0.5">
            Confirm <span class="text-ink-900 font-mono">{props.email}</span> to
            start saving configs.{' '}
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
          class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-md border bg-white px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-50"
        >
          {resending() ? 'Sending…' : 'Resend code'}
        </button>
        <A
          href="/verify-email"
          class="bg-ink-900 hover:bg-ink-800 px-3 py-1.5 text-xs font-medium text-white transition-colors"
        >
          Enter code
        </A>
      </div>
    </div>
  )
}
