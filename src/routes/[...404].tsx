import { A } from '@solidjs/router'

export function NotFound() {
  return (
    <div class="bg-steel-50 flex min-h-screen items-center justify-center px-6">
      <div class="border-steel-200 w-full max-w-md rounded-md border bg-white p-10 text-center">
        <p class="tac-label text-olive-600">Error 404</p>
        <h1 class="font-display text-ink-900 mt-3 text-4xl font-black tracking-tight uppercase">
          Page not found
        </h1>
        <p class="text-steel-600 mt-3 text-sm">
          This page doesn&apos;t exist. Check the address, or head back home.
        </p>
        <A
          href="/home"
          class="bg-ink-900 hover:bg-ink-800 mt-8 inline-flex items-center justify-center px-5 py-2.5 text-sm font-medium text-white transition-colors"
        >
          Back to home
        </A>
      </div>
    </div>
  )
}

export default NotFound
