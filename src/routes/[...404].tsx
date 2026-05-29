import { A } from '@solidjs/router'

export function NotFound() {
  return (
    <div class="flex min-h-screen items-center justify-center bg-steel-50 px-6">
      <div class="w-full max-w-md border border-steel-200 bg-white p-10 text-center">
        <p class="tac-label text-olive-600">Error 404</p>
        <h1 class="mt-3 font-display text-4xl font-black tracking-tight text-ink-900 uppercase">
          Page not found
        </h1>
        <p class="mt-3 text-sm text-steel-600">
          This page doesn&apos;t exist. Check the address, or head back home.
        </p>
        <A
          href="/home"
          class="mt-8 inline-flex items-center justify-center bg-ink-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink-800"
        >
          Back to home
        </A>
      </div>
    </div>
  )
}

export default NotFound
