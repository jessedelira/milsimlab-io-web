import { Icon } from 'solid-heroicons'
import { checkCircle } from 'solid-heroicons/outline'

export function AccountCreatedModal() {
  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div class="fixed inset-0 bg-ink-950/60 backdrop-blur-sm" />

      <div class="relative z-50 w-full max-w-md rounded-none border border-steel-200 bg-white p-8 shadow-xl">
        <div class="flex h-12 w-12 items-center justify-center rounded-none border border-olive-600 bg-olive-100 text-olive-700">
          <Icon
            path={checkCircle}
            class="h-6 w-6"
          />
        </div>
        <h2 class="mt-5 text-2xl font-extrabold tracking-tight text-ink-900 uppercase">
          You're in.
        </h2>
        <p class="mt-2 text-base text-steel-600">
          Account created. Signing you in now — your dashboard is one moment
          away.
        </p>
      </div>
    </div>
  )
}
