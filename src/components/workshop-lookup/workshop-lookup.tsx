import { A } from '@solidjs/router'
import { createSignal, For, Show } from 'solid-js'
import { Icon } from 'solid-heroicons'
import {
  arrowLeft,
  check,
  cpuChip,
  lockClosed,
  magnifyingGlass,
  plus,
  userGroup,
  xMark,
} from 'solid-heroicons/outline'

import {
  looksLikeModId,
  lookupMod,
  searchMods,
  type WorkshopMod,
  type WorkshopScenario,
  type WorkshopSearchHit,
} from '../../api/services/workshop.service'

/**
 * Free users can paste mod IDs / URLs to look up exact mods (rate-limited
 * server-side to 5/day). Free-text name search remains Pro-only because the
 * backend enriches each result with a per-mod fetch (≈5 lookups/search),
 * which would burn a free user's whole daily quota in one click.
 *
 * canLookup gates the input itself (verified email required); canSearch
 * gates only the search-by-name path inside the input.
 */
export function WorkshopLookup(props: {
  canLookup: boolean
  canSearch: boolean
  isModInConfig: (modId: string) => boolean
  onAddMod: (mod: WorkshopMod) => void
  onUseScenario: (scenario: WorkshopScenario, mod: WorkshopMod) => void
  /** Fires when a mod is successfully fetched (even before user adds it). */
  onLookupResult?: (mod: WorkshopMod) => void
}) {
  return (
    <Show
      when={props.canLookup}
      fallback={<UpgradeOverlay />}
    >
      <WorkshopLookupForm
        canSearch={props.canSearch}
        isModInConfig={props.isModInConfig}
        onAddMod={props.onAddMod}
        onUseScenario={props.onUseScenario}
        onLookupResult={props.onLookupResult}
      />
    </Show>
  )
}

type Mode = 'idle' | 'lookup' | 'search'

function WorkshopLookupForm(props: {
  canSearch: boolean
  isModInConfig: (modId: string) => boolean
  onAddMod: (mod: WorkshopMod) => void
  onUseScenario: (scenario: WorkshopScenario, mod: WorkshopMod) => void
  onLookupResult?: (mod: WorkshopMod) => void
}) {
  const [input, setInput] = createSignal('')
  const [mode, setMode] = createSignal<Mode>('idle')
  const [loading, setLoading] = createSignal(false)
  const [result, setResult] = createSignal<WorkshopMod | undefined>()
  const [searchResults, setSearchResults] = createSignal<WorkshopSearchHit[]>([])
  const [error, setError] = createSignal<string | undefined>()
  // Quota-exhausted is shown as a friendly amber banner rather than a red
  // error. Set when the server returns the 402 "Free plan is limited..."
  // copy (string-matched — apiClient surfaces the API's `error` field as
  // the thrown Error message).
  const [quotaError, setQuotaError] = createSignal<string | undefined>()
  const [scenariosOpen, setScenariosOpen] = createSignal(false)

  // Derived intent: ID-ish input (raw hex or URL) → lookup; otherwise search.
  const intent = (): 'lookup' | 'search' | 'empty' => {
    const v = input().trim()
    if (v === '') return 'empty'
    return looksLikeModId(v) ? 'lookup' : 'search'
  }

  const inputHint = () => {
    const v = input().trim()
    if (v === '') return ''
    if (intent() === 'lookup') {
      return v.includes('workshop/')
        ? 'URL detected — will look up by ID.'
        : 'ID detected — will look up the exact mod.'
    }
    if (v.length < 2) return 'Type at least 2 characters to search by name.'
    if (!props.canSearch) {
      return 'Name search is a Pro feature — paste the mod’s ID or workshop URL to look it up.'
    }
    return `Searching by name — will return the most popular matches.`
  }

  // Friendly banner when free user is out of daily lookups. Matches the
  // server's 402 message (`Free plan is limited to N workshop lookups per
  // day. ...`). Anything else still surfaces as a plain red error.
  function isQuotaError(message: string): boolean {
    return /workshop lookups per day/i.test(message)
  }

  function surfaceError(err: unknown) {
    const message = err instanceof Error ? err.message : 'Lookup failed.'
    if (isQuotaError(message)) {
      setQuotaError(message)
      setError(undefined)
    } else {
      setError(message)
    }
  }

  async function submit() {
    const v = input().trim()
    if (v === '' || loading()) return
    // Hard-stop search for free users at the client too — the server would
    // 402 anyway, but a tooltip + disabled button is a better UX than a
    // round-trip.
    if (intent() === 'search' && !props.canSearch) return
    setError(undefined)
    setQuotaError(undefined)
    setResult(undefined)
    setSearchResults([])
    setScenariosOpen(false)
    setLoading(true)
    try {
      if (intent() === 'lookup') {
        setMode('lookup')
        const mod = await lookupMod(v)
        setResult(mod)
        props.onLookupResult?.(mod)
      } else {
        if (v.length < 2) {
          setError('Type at least 2 characters to search.')
          setLoading(false)
          return
        }
        setMode('search')
        const hits = await searchMods(v)
        setSearchResults(hits)
      }
    } catch (err) {
      surfaceError(err)
    } finally {
      setLoading(false)
    }
  }

  async function pickFromSearch(hit: WorkshopSearchHit) {
    if (loading()) return
    setLoading(true)
    setError(undefined)
    setQuotaError(undefined)
    try {
      const mod = await lookupMod(hit.id)
      setResult(mod)
      setScenariosOpen(false)
      props.onLookupResult?.(mod)
      setMode('lookup')
    } catch (err) {
      surfaceError(err)
    } finally {
      setLoading(false)
    }
  }

  function handleAdd() {
    const mod = result()
    if (!mod) return
    props.onAddMod(mod)
    // Keep the search results list around when the user came from a search,
    // so they can chain-add. The added mod will now show the "Added" badge.
    if (searchResults().length > 0) {
      setResult(undefined)
      setMode('search')
    } else {
      setInput('')
      setResult(undefined)
      setMode('idle')
    }
  }

  function backToResults() {
    setResult(undefined)
    setMode('search')
  }

  const submitDisabled = () => {
    if (loading()) return true
    const v = input().trim()
    if (v === '') return true
    if (intent() === 'search' && v.length < 2) return true
    // Free users can't search-by-name — Pro upsell happens via the badge and
    // the tooltip on the disabled Search button.
    if (intent() === 'search' && !props.canSearch) return true
    return false
  }

  const submitLabel = () => {
    if (loading()) return intent() === 'search' ? 'Searching…' : 'Looking up…'
    return intent() === 'search' ? 'Search' : 'Look up'
  }

  const submitTitle = () => {
    if (intent() === 'search' && !props.canSearch) {
      return 'Searching by name is a Pro feature. Click to upgrade.'
    }
    return undefined
  }

  // Show the Pro badge when the user is typing free text AND can't search.
  // We don't show it on lookup intent (mod IDs work for free users) or when
  // the input is empty.
  const showProBadgeOnInput = () =>
    !props.canSearch && intent() === 'search'

  return (
    <div class="rounded-xl border border-gray-200 bg-white p-4">
      <div class="flex items-start gap-2">
        <div class="relative flex-1">
          <Icon
            path={magnifyingGlass}
            class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
          />
          <input
            type="text"
            value={input()}
            onInput={(e) => {
              setInput(e.currentTarget.value)
              setError(undefined)
              setQuotaError(undefined)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault()
                void submit()
              }
            }}
            placeholder={
              props.canSearch
                ? 'Search a mod by name, or paste an ID / workshop URL'
                : 'Paste a mod ID or workshop URL'
            }
            class={`w-full rounded-full border border-gray-200 bg-white py-2 pl-9 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none ${
              showProBadgeOnInput() ? 'pr-14' : 'pr-3'
            }`}
          />
          {/* Pro badge inside the input, only when a free user is typing
              free-text (i.e. their input would route to /search). Anchors to
              checkout so the click is one tap away. */}
          <Show when={showProBadgeOnInput()}>
            <A
              href="/checkout?tier=pro"
              title="Searching by name is a Pro feature. Click to upgrade."
              class="absolute top-1/2 right-2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase hover:bg-emerald-200"
            >
              Pro
            </A>
          </Show>
        </div>
        {/* When search is locked AND the user is typing free text, render
            the action as an A so the disabled-looking button still
            navigates to checkout. Otherwise it's a normal submit button. */}
        <Show
          when={intent() === 'search' && !props.canSearch}
          fallback={
            <button
              type="button"
              onClick={() => void submit()}
              disabled={submitDisabled()}
              title={submitTitle()}
              class="rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
            >
              {submitLabel()}
            </button>
          }
        >
          <A
            href="/checkout?tier=pro"
            title="Searching by name is a Pro feature. Click to upgrade."
            class="inline-flex items-center gap-1.5 rounded-full bg-gray-400 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-500"
          >
            <Icon
              path={lockClosed}
              class="h-3.5 w-3.5"
            />
            Search
          </A>
        </Show>
      </div>

      <Show when={inputHint()}>
        <p class="mt-2 text-xs text-gray-500">{inputHint()}</p>
      </Show>

      <Show when={quotaError()}>
        <div class="mt-3 flex items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          <p>
            You've used all 5 of today's free lookups. Upgrade for unlimited.
          </p>
          <A
            href="/checkout?tier=pro"
            class="shrink-0 rounded-full bg-amber-900 px-3 py-1 text-xs font-medium text-white hover:bg-amber-800"
          >
            Upgrade
          </A>
        </div>
      </Show>

      <Show when={error()}>
        <p class="mt-3 flex items-start gap-1 text-sm text-red-600">
          <span aria-hidden="true">⚠</span>
          <span>{error()}</span>
        </p>
      </Show>

      <Show when={loading()}>
        <div class="mt-4 h-32 animate-pulse rounded-xl border border-gray-100 bg-gray-50" />
      </Show>

      {/* Search results list */}
      <Show
        when={mode() === 'search' && !loading() && searchResults().length > 0}
      >
        <div class="mt-4 space-y-2">
          <div class="flex items-center justify-between gap-3">
            <p class="text-xs text-gray-500">
              Top {searchResults().length} by downloads
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchResults([])
                setMode('idle')
                setInput('')
                setError(undefined)
              }}
              class="inline-flex items-center gap-1 rounded-full border border-gray-200 bg-white px-2.5 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <Icon
                path={xMark}
                class="h-3.5 w-3.5"
              />
              Clear
            </button>
          </div>
          <ul class="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200">
            <For each={searchResults()}>
              {(hit) => {
                const already = () => props.isModInConfig(hit.id)
                return (
                  <li>
                    <button
                      type="button"
                      onClick={() => {
                        if (already()) return
                        void pickFromSearch(hit)
                      }}
                      disabled={loading() || already()}
                      class={`flex w-full items-start gap-3 px-3 py-2 text-left transition-colors ${
                        already()
                          ? 'cursor-not-allowed bg-gray-50/60 opacity-70'
                          : 'hover:bg-gray-50 disabled:cursor-not-allowed'
                      }`}
                    >
                      <Show
                        when={hit.thumbnailUrl}
                        fallback={
                          <div class="flex h-10 w-16 shrink-0 items-center justify-center rounded-md bg-emerald-100 text-emerald-700">
                            <Icon
                              path={cpuChip}
                              class="h-4 w-4"
                            />
                          </div>
                        }
                      >
                        <img
                          src={hit.thumbnailUrl ?? ''}
                          alt={hit.name}
                          class="h-10 w-16 shrink-0 rounded-md object-cover"
                        />
                      </Show>
                      <div class="min-w-0 flex-1">
                        <div class="flex items-baseline justify-between gap-2">
                          <span class="flex min-w-0 items-center gap-2">
                            <span class="truncate text-sm font-medium text-gray-900">
                              {hit.name}
                            </span>
                            <Show when={already()}>
                              <span class="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase">
                                <Icon
                                  path={check}
                                  class="h-3 w-3"
                                />
                                Added
                              </span>
                            </Show>
                          </span>
                          <span class="shrink-0 font-mono text-[11px] text-gray-500">
                            v{hit.latestVersion || '?'}
                          </span>
                        </div>
                        <div class="flex flex-wrap items-center gap-2 text-[11px] text-gray-500">
                          <Show when={hit.authorName}>
                            <span>by {hit.authorName}</span>
                          </Show>
                          <span
                            class="inline-flex items-center gap-1"
                            title={`${(hit.downloadCount ?? 0).toLocaleString()} downloads`}
                          >
                            <Icon
                              path={userGroup}
                              class="h-3 w-3 text-gray-400"
                            />
                            {(hit.downloadCount ?? 0).toLocaleString()} downloads
                          </span>
                          <Show when={hit.rating > 0}>
                            <span>★ {(hit.rating * 100).toFixed(0)}%</span>
                          </Show>
                        </div>
                        <Show when={hit.summary}>
                          <p class="mt-0.5 line-clamp-1 text-xs text-gray-600">
                            {hit.summary}
                          </p>
                        </Show>
                      </div>
                    </button>
                  </li>
                )
              }}
            </For>
          </ul>
        </div>
      </Show>

      {/* Empty search */}
      <Show
        when={
          mode() === 'search' && !loading() && searchResults().length === 0 && !error()
        }
      >
        <p class="mt-4 rounded-xl border border-dashed border-gray-200 bg-gray-50 px-4 py-6 text-center text-sm text-gray-500">
          No mods found. Try a different name, or paste the mod's 16-character
          workshop ID directly.
        </p>
      </Show>

      {/* Detail card (after lookup, or after picking from search) */}
      <Show when={result()}>
        {(modAccessor) => {
          const mod = modAccessor()
          const already = () => props.isModInConfig(mod.id)
          return (
            // relative + z-[15] so this card paints ABOVE the section's
            // sticky sub-header (z-10) when they overlap during scroll, but
            // still BELOW the outer page header (z-20) and any popovers
            // (z-30). The expanded scenarios list below would otherwise get
            // covered by the bar.
            <div class="relative z-[15] mt-4 overflow-hidden rounded-xl border border-gray-200 bg-white">
              <Show when={searchResults().length > 0}>
                <button
                  type="button"
                  onClick={backToResults}
                  class="flex w-full items-center gap-1.5 border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-100"
                >
                  <Icon
                    path={arrowLeft}
                    class="h-3.5 w-3.5"
                  />
                  Back to results
                </button>
              </Show>
              <div class="flex gap-4 p-4">
                <Show
                  when={mod.thumbnailUrl}
                  fallback={
                    <div class="flex h-20 w-32 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
                      <Icon
                        path={cpuChip}
                        class="h-8 w-8"
                      />
                    </div>
                  }
                >
                  <img
                    src={mod.thumbnailUrl ?? ''}
                    alt={mod.name}
                    class="h-20 w-32 shrink-0 rounded-lg object-cover"
                  />
                </Show>
                <div class="min-w-0 flex-1">
                  <div class="flex items-start justify-between gap-3">
                    <div class="min-w-0">
                      <h3 class="truncate text-sm font-semibold text-gray-900">
                        {mod.name}
                      </h3>
                      <p class="mt-0.5 truncate text-xs text-gray-500">
                        by {mod.author.name || 'unknown'} ·{' '}
                        <span class="font-mono">{mod.id}</span>
                      </p>
                    </div>
                    <span class="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-50 px-2 py-0.5 font-mono text-xs text-blue-700">
                      <Icon
                        path={cpuChip}
                        class="h-3 w-3"
                      />
                      {mod.latestVersion || 'unknown'}
                    </span>
                  </div>
                  <p class="mt-2 line-clamp-2 text-xs text-gray-600">
                    {mod.summary || mod.description.slice(0, 160)}
                  </p>
                  <div class="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-gray-500">
                    <span class="inline-flex items-center gap-1">
                      <Icon
                        path={userGroup}
                        class="h-3 w-3 text-gray-400"
                      />
                      {(mod.downloadCount ?? 0).toLocaleString()} downloads
                    </span>
                    <Show when={(mod.subscriberCount ?? 0) > 0}>
                      <span>
                        {(mod.subscriberCount ?? 0).toLocaleString()}{' '}
                        subscribers
                      </span>
                    </Show>
                    <Show when={mod.ratingCount > 0}>
                      <span>
                        ★ {(mod.rating * 100).toFixed(0)}% ·{' '}
                        {mod.ratingCount.toLocaleString()} ratings
                      </span>
                    </Show>
                    <Show when={mod.gameVersion}>
                      <span>game {mod.gameVersion}</span>
                    </Show>
                  </div>
                </div>
              </div>

              <div class="flex items-center justify-between gap-2 border-t border-gray-100 bg-gray-50 px-4 py-2">
                <Show
                  when={mod.scenarios.length > 0}
                  fallback={<span />}
                >
                  <button
                    type="button"
                    onClick={() => setScenariosOpen((v) => !v)}
                    class="text-xs font-medium text-gray-700 hover:text-gray-900 hover:underline"
                  >
                    {scenariosOpen() ? 'Hide' : 'Show'} {mod.scenarios.length}{' '}
                    scenario{mod.scenarios.length === 1 ? '' : 's'}
                  </button>
                </Show>
                <button
                  type="button"
                  onClick={handleAdd}
                  disabled={already()}
                  class={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                    already()
                      ? 'cursor-not-allowed bg-gray-200 text-gray-500'
                      : 'bg-gray-900 text-white hover:bg-gray-800'
                  }`}
                >
                  <Icon
                    path={already() ? check : plus}
                    class="h-3.5 w-3.5"
                  />
                  {already() ? 'Already added' : 'Add to config'}
                </button>
              </div>

              <Show when={scenariosOpen() && mod.scenarios.length > 0}>
                <div class="divide-y divide-gray-100 border-t border-gray-100">
                  <For each={mod.scenarios}>
                    {(scenario) => (
                      <div class="flex items-center justify-between gap-3 px-4 py-2.5">
                        <div class="min-w-0">
                          <div class="truncate text-sm font-medium text-gray-900">
                            {scenario.name}
                          </div>
                          <div class="truncate font-mono text-[11px] text-gray-500">
                            {scenario.gameId}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => props.onUseScenario(scenario, mod)}
                          class="shrink-0 rounded-full border border-gray-200 bg-white px-3 py-1.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                        >
                          Use this scenario
                        </button>
                      </div>
                    )}
                  </For>
                </div>
              </Show>
            </div>
          )
        }}
      </Show>
    </div>
  )
}

function UpgradeOverlay() {
  return (
    <div class="rounded-2xl border border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-8 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
        <Icon
          path={lockClosed}
          class="h-6 w-6"
        />
      </div>
      <p class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase">
        Pro feature
      </p>
      <h3 class="mt-3 text-lg font-semibold text-gray-900">
        Search by name or paste an ID — we'll find the rest.
      </h3>
      <p class="mx-auto mt-2 max-w-md text-sm text-gray-600">
        Auto-fill name, version, and scenarios from the workshop. No more
        copy-pasting from 20 browser tabs.
      </p>
      <A
        href="/checkout?tier=pro"
        class="mt-6 inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Upgrade to Pro
      </A>
    </div>
  )
}

// Re-export so the editable mods table can use the same icon.
export { xMark }
