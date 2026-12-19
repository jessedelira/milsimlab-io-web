import { createEffect, createSignal, onCleanup } from 'solid-js'

// For views that show a loading state on every request and await manual reloads.
export function createRequest<K, T>(
  key: () => K,
  fetch: (key: K) => Promise<T>,
) {
  const [data, setData] = createSignal<T>()
  const [loading, setLoading] = createSignal(true)
  const [error, setError] = createSignal<unknown>()
  let requestId = 0

  async function load(value: K) {
    const id = ++requestId
    setLoading(true)
    setError(undefined)
    try {
      const result = await fetch(value)
      if (id === requestId) setData(() => result)
    } catch (err) {
      if (id === requestId) setError(() => err)
      throw err
    } finally {
      if (id === requestId) setLoading(false)
    }
  }

  createEffect(key, (value) => {
    void load(value).catch(() => {})
  })
  onCleanup(() => {
    requestId++
  })

  return Object.assign(data, { loading, error, reload: () => load(key()) })
}
