import { useNavigate } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import {
  check,
  exclamationTriangle,
  magnifyingGlass,
  xMark,
} from 'solid-heroicons/outline'
import { createSignal, For, Show } from 'solid-js'

import {
  type LiveServerInfo,
  type LiveServerSummary,
  lookupServer,
  searchServers,
} from '../../api/services/servers.service'

interface CopyFromServerModalProps {
  onClose: () => void
}

type LookupMode = 'address' | 'name'

/**
 * "Copy from existing server" — find any public Reforger server by ip:port
 * (as shown in the in-game browser) or by name, preview its mod list and
 * scenario, then jump into the editor with a prefilled new config.
 */
export function CopyFromServerModal(props: CopyFromServerModalProps) {
  const navigate = useNavigate()
  const [mode, setMode] = createSignal<LookupMode>('address')
  const [ip, setIp] = createSignal('')
  const [port, setPort] = createSignal('')
  const [query, setQuery] = createSignal('')
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal<string>()
  const [result, setResult] = createSignal<LiveServerInfo>()
  const [matches, setMatches] = createSignal<LiveServerSummary[]>()

  const ipValid = () => {
    const parts = ip().trim().split('.')
    return (
      parts.length === 4 &&
      parts.every((p) => /^\d{1,3}$/.test(p) && Number(p) <= 255)
    )
  }
  const portValid = () => {
    const n = Number(port().trim())
    return Number.isInteger(n) && n >= 1 && n <= 65535
  }
  const canLookup = () => ipValid() && portValid() && !busy()
  const canSearch = () => query().trim().length >= 2 && !busy()

  function switchMode(next: LookupMode) {
    if (mode() === next) return
    setMode(next)
    setError(undefined)
    setResult(undefined)
    setMatches(undefined)
  }

  async function runLookup(lookupIp: string, lookupPort: number) {
    setBusy(true)
    setError(undefined)
    setResult(undefined)
    try {
      setResult(await lookupServer(lookupIp, lookupPort))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't look up that server.",
      )
    } finally {
      setBusy(false)
    }
  }

  async function handleLookup(e: Event) {
    e.preventDefault()
    if (!canLookup()) return
    // Strip leading zeros ("010.0.0.1" → "10.0.0.1") — the API rejects them.
    const normalizedIp = ip().trim().split('.').map(Number).join('.')
    await runLookup(normalizedIp, Number(port().trim()))
  }

  async function handleSearch(e: Event) {
    e.preventDefault()
    if (!canSearch()) return
    setBusy(true)
    setError(undefined)
    setResult(undefined)
    setMatches(undefined)
    try {
      setMatches(await searchServers(query().trim()))
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Couldn't search for servers.",
      )
    } finally {
      setBusy(false)
    }
  }

  function handleUse() {
    const server = result()
    if (!server) return
    navigate('/configs/new', { state: { copyFromServer: server } })
  }

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        class="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={() => props.onClose()}
      />

      <div class="border-steel-300 relative z-50 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-none border bg-white shadow-xl">
        {/* Header */}
        <div class="border-steel-200 flex items-start justify-between border-b px-6 py-5">
          <div>
            <h2 class="text-ink-900 text-xl font-extrabold tracking-tight uppercase">
              Copy from existing server
            </h2>
            <p class="text-steel-600 mt-1 text-sm">
              Find a public server by IP and port (from the in-game browser) or
              by name to copy its mod list and scenario into a new config.
            </p>
          </div>
          <button
            type="button"
            onClick={() => props.onClose()}
            class="text-steel-400 hover:bg-steel-100 hover:text-steel-700 rounded-none p-1.5"
            aria-label="Close"
          >
            <Icon
              path={xMark}
              class="h-5 w-5"
            />
          </button>
        </div>

        {/* Body */}
        <div class="flex-1 overflow-y-auto px-6 py-5">
          {/* Mode tabs */}
          <div class="border-steel-300 flex border">
            <For
              each={
                [
                  ['address', 'By IP & port'],
                  ['name', 'By name'],
                ] as Array<[LookupMode, string]>
              }
            >
              {([value, label]) => (
                <button
                  type="button"
                  onClick={() => switchMode(value)}
                  class={`flex-1 px-3 py-2 text-sm font-medium transition-colors ${
                    mode() === value
                      ? 'bg-ink-900 text-white'
                      : 'text-steel-600 hover:bg-steel-100 bg-white'
                  }`}
                >
                  {label}
                </button>
              )}
            </For>
          </div>

          <Show when={mode() === 'address'}>
            <form
              class="mt-4 flex items-end gap-2"
              onSubmit={(e) => void handleLookup(e)}
            >
              <div class="flex-1">
                <label
                  for="copy-server-ip"
                  class="tac-label text-steel-500 block"
                >
                  Server IP
                </label>
                <input
                  id="copy-server-ip"
                  type="text"
                  inputmode="decimal"
                  placeholder="203.0.113.42"
                  value={ip()}
                  onInput={(e) => setIp(e.currentTarget.value)}
                  class="border-steel-300 text-ink-900 placeholder-steel-400 mt-1.5 w-full rounded-none border bg-white px-3 py-2 font-mono text-sm focus:border-olive-600 focus:outline-none"
                />
              </div>
              <div class="w-28">
                <label
                  for="copy-server-port"
                  class="tac-label text-steel-500 block"
                >
                  Port
                </label>
                <input
                  id="copy-server-port"
                  type="text"
                  inputmode="numeric"
                  placeholder="2001"
                  value={port()}
                  onInput={(e) => setPort(e.currentTarget.value)}
                  class="border-steel-300 text-ink-900 placeholder-steel-400 mt-1.5 w-full rounded-none border bg-white px-3 py-2 font-mono text-sm focus:border-olive-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!canLookup()}
                class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-400 inline-flex items-center gap-2 rounded-none px-4 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed"
              >
                <Show
                  when={!busy()}
                  fallback={
                    <span class="inline-block h-3.5 w-3.5 animate-spin rounded-none border-2 border-white border-t-transparent" />
                  }
                >
                  <Icon
                    path={magnifyingGlass}
                    class="h-4 w-4"
                  />
                </Show>
                Look up
              </button>
            </form>
          </Show>

          <Show when={mode() === 'name'}>
            <form
              class="mt-4 flex items-end gap-2"
              onSubmit={(e) => void handleSearch(e)}
            >
              <div class="flex-1">
                <label
                  for="copy-server-name"
                  class="tac-label text-steel-500 block"
                >
                  Server name
                </label>
                <input
                  id="copy-server-name"
                  type="text"
                  placeholder="e.g. 77th JSOC"
                  value={query()}
                  onInput={(e) => setQuery(e.currentTarget.value)}
                  class="border-steel-300 text-ink-900 placeholder-steel-400 mt-1.5 w-full rounded-none border bg-white px-3 py-2 text-sm focus:border-olive-600 focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={!canSearch()}
                class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-400 inline-flex items-center gap-2 rounded-none px-4 py-2 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed"
              >
                <Show
                  when={!busy()}
                  fallback={
                    <span class="inline-block h-3.5 w-3.5 animate-spin rounded-none border-2 border-white border-t-transparent" />
                  }
                >
                  <Icon
                    path={magnifyingGlass}
                    class="h-4 w-4"
                  />
                </Show>
                Search
              </button>
            </form>

            <Show when={matches()}>
              {(servers) => (
                <Show
                  when={servers().length > 0}
                  fallback={
                    <p class="text-steel-600 mt-4 text-sm">
                      No live Reforger servers matched that name.
                    </p>
                  }
                >
                  <ul class="border-steel-200 divide-steel-100 mt-4 max-h-56 divide-y overflow-y-auto border">
                    <For each={servers()}>
                      {(server) => (
                        <li>
                          <button
                            type="button"
                            disabled={busy()}
                            onClick={() =>
                              void runLookup(server.ip, server.port)
                            }
                            class={`hover:bg-steel-50 w-full px-4 py-2.5 text-left transition-colors disabled:cursor-not-allowed ${
                              result()?.battlemetricsId ===
                              server.battlemetricsId
                                ? 'bg-steel-100'
                                : ''
                            }`}
                          >
                            <span class="text-ink-900 block truncate text-sm font-medium">
                              {server.name}
                            </span>
                            <span class="text-steel-500 mt-0.5 block font-mono text-xs">
                              {server.ip}:{server.port} · {server.players}/
                              {server.maxPlayers} players · {server.modCount}{' '}
                              mod
                              {server.modCount === 1 ? '' : 's'} ·{' '}
                              {server.status}
                            </span>
                          </button>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              )}
            </Show>
          </Show>

          <Show when={error()}>
            <div class="mt-4 flex items-start gap-2 rounded-none border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
              <Icon
                path={exclamationTriangle}
                class="mt-0.5 h-4 w-4 shrink-0"
              />
              <p>{error()}</p>
            </div>
          </Show>

          <Show when={result()}>
            {(server) => (
              <div class="border-steel-200 mt-5 rounded-none border">
                {/* Server summary */}
                <div class="border-steel-200 bg-steel-50 border-b px-4 py-3">
                  <p class="text-ink-900 truncate text-sm font-semibold">
                    {server().name}
                  </p>
                  <p class="text-steel-500 mt-0.5 font-mono text-xs">
                    {server().ip}:{server().port} · {server().players}/
                    {server().maxPlayers} players · {server().status}
                  </p>
                </div>

                {/* Scenario */}
                <div class="border-steel-200 border-b px-4 py-3">
                  <p class="tac-label text-steel-500">Scenario</p>
                  <p class="text-ink-900 mt-1 text-sm font-medium">
                    {server().scenarioName ?? 'Unknown'}
                  </p>
                  <Show
                    when={server().scenarioId}
                    fallback={
                      <p class="mt-1 text-xs text-amber-700">
                        Couldn't match this name to a scenario ID — you'll pick
                        the scenario in the editor.
                      </p>
                    }
                  >
                    <p class="text-steel-500 mt-1 truncate font-mono text-xs">
                      {server().scenarioId}
                    </p>
                  </Show>
                </div>

                {/* Mods */}
                <div class="px-4 py-3">
                  <p class="tac-label text-steel-500">
                    Mods to declare ({server().mods.length})
                  </p>
                  <Show
                    when={server().mods.length > 0}
                    fallback={
                      <p class="text-steel-600 mt-1 text-sm">
                        This server runs no workshop mods.
                      </p>
                    }
                  >
                    <ul class="divide-steel-100 mt-2 max-h-48 divide-y overflow-y-auto">
                      <For each={server().mods}>
                        {(mod) => (
                          <li class="flex items-baseline justify-between gap-3 py-1.5 text-sm">
                            <span class="text-ink-900 truncate">
                              {mod.name}
                            </span>
                            <span class="text-steel-400 shrink-0 font-mono text-xs">
                              {mod.modId}
                              {mod.version ? ` · v${mod.version}` : ''}
                            </span>
                          </li>
                        )}
                      </For>
                    </ul>
                  </Show>

                  {/* Optional chaining: tolerate an older API that doesn't
                      send the dependency fields yet (deploy skew). */}
                  <Show when={(server().dependencyMods?.length ?? 0) > 0}>
                    <details class="border-steel-200 bg-steel-50 mt-3 rounded-none border px-3 py-2">
                      <summary class="text-steel-600 cursor-pointer text-xs">
                        {server().dependencyMods.length} dependenc
                        {server().dependencyMods.length === 1
                          ? 'y'
                          : 'ies'}{' '}
                        excluded — Reforger downloads these automatically with
                        the mods above
                      </summary>
                      <ul class="divide-steel-100 mt-2 max-h-32 divide-y overflow-y-auto">
                        <For each={server().dependencyMods}>
                          {(mod) => (
                            <li class="flex items-baseline justify-between gap-3 py-1 text-xs">
                              <span class="text-steel-600 truncate">
                                {mod.name}
                              </span>
                              <span class="text-steel-400 shrink-0 font-mono">
                                {mod.modId}
                              </span>
                            </li>
                          )}
                        </For>
                      </ul>
                    </details>
                  </Show>

                  <Show when={server().dependenciesResolved === false}>
                    <p class="mt-2 text-xs text-amber-700">
                      Couldn't verify every mod's dependencies, so some listed
                      mods may be ones Reforger would download automatically
                      anyway. Look the server up again in a minute for a cleaner
                      list.
                    </p>
                  </Show>
                </div>
              </div>
            )}
          </Show>
        </div>

        {/* Footer */}
        <div class="border-steel-200 bg-steel-50 flex items-center justify-end gap-2 border-t px-6 py-4">
          <button
            type="button"
            onClick={() => props.onClose()}
            class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-4 py-2 text-sm font-medium"
          >
            Cancel
          </button>
          <Show when={result()}>
            <button
              type="button"
              onClick={handleUse}
              class="bg-ink-900 hover:bg-ink-800 inline-flex items-center gap-2 rounded-none px-5 py-2 text-sm font-medium text-white"
            >
              <Icon
                path={check}
                class="h-4 w-4"
              />
              Use as new config
            </button>
          </Show>
        </div>
      </div>
    </div>
  )
}
