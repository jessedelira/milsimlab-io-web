import { createEffect, createSignal } from 'solid-js'
import type { Accessor } from 'solid-js'

export interface AsyncData<T> {
  /** Last loaded value, or `undefined` until the first successful load. */
  data: Accessor<T | undefined>
  /** `true` while a request is in flight. */
  loading: Accessor<boolean>
  /** The last error, or `undefined` after a successful load. */
  error: Accessor<unknown>
  /** Re-run the request, keeping the visible data until the new one lands. */
  refetch: () => Promise<void>
}

/**
 * A small replacement for Solid 1's `createResource`.
 *
 * Solid 2 removed `createResource` in favour of async memos, but this app
 * needs an explicit `loading`/`error`/`refetch` triple for its list screens,
 * so this is built as a custom primitive instead: an effect whose compute
 * phase calls `fetcher` (tracking whatever signals it reads, such as a route
 * param) and whose apply phase waits for the promise and stores the result.
 *
 * ```ts
 * const configs = createAsyncData(listConfigs)
 * configs.data() // T | undefined
 * await configs.refetch()
 * ```
 */
export function createAsyncData<T>(fetcher: () => Promise<T>): AsyncData<T> {
  const [data, setData] = createSignal<T>()
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<unknown>()

  let requestId = 0

  function settle(promise: Promise<T>): Promise<void> {
    const id = ++requestId
    setLoading(true)

    return promise.then(
      (value) => {
        if (id !== requestId) return
        setData(() => value)
        setError(undefined)
        setLoading(false)
      },
      (err: unknown) => {
        if (id !== requestId) return
        setError(err)
        setLoading(false)
      },
    )
  }

  createEffect(
    () => {
      try {
        // Wrap in an object so Solid's async computation support does not
        // await the request itself, our own `settle` handles rejection.
        return { request: fetcher() }
      } catch (err) {
        return { request: Promise.reject(err) as Promise<T> }
      }
    },
    ({ request }) => {
      void settle(request)
    },
  )

  return { data, loading, error, refetch: () => settle(fetcher()) }
}
