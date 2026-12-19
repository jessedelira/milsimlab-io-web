import { useNavigate } from '@solidjs/router'
import {
  createMemo,
  createSignal,
  Errored,
  For,
  Loading,
  Match,
  refresh,
  Show,
  Switch,
  type Setter,
} from 'solid-js'

import { createPortalSession } from '../api/services/billing.service'
import { listInvitations } from '../api/services/collections.service'
import {
  deleteConfig,
  duplicateConfig,
  getConfig,
  listConfigs,
} from '../api/services/configs.service'
import { VerifyEmailBanner } from '../components/banner/verify-email-banner'
import { CopyFromServerModal } from '../components/copy-from-server/copy-from-server'
import {
  Icon,
  arrowPath,
  arrowUpTray,
  check,
  clipboard,
  documentDuplicate,
  envelope,
  globeAlt,
  magnifyingGlass,
  plus,
  puzzlePiece,
  serverStack,
  trash,
  userGroup,
  xMark,
} from '../components/icon'
import { ImportConfigsModal } from '../components/import-configs/import-configs'
import { useAuth } from '../contexts/auth-context'
import type { ConfigStatus, SavedConfigSummary } from '../data/configs'
import {
  type AccessState,
  accessState,
  hasActiveSubscription,
  hasFullAccess,
  trialDaysRemaining,
} from '../utils/access'

type StatusFilter = 'all' | ConfigStatus
type SavedConfig = SavedConfigSummary

export function Home() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [statusFilter, setStatusFilter] = createSignal<StatusFilter>('all')
  const [searchQuery, setSearchQuery] = createSignal('')
  const configs = createMemo(() => listConfigs())
  const [showImport, setShowImport] = createSignal(false)
  const [showCopyFromServer, setShowCopyFromServer] = createSignal(false)

  // Load pending collection invitations in parallel with configs. We never
  // block the page on this, if it errors or is still loading, we just hide
  // the banner.
  const invitations = createMemo(async () => {
    try {
      return await listInvitations()
    } catch (err) {
      console.error('[home] listInvitations failed', err)
      return []
    }
  })
  const invitationCount = () => invitations().length

  const statusCounts = createMemo(() => {
    const counts: Record<StatusFilter, number> = {
      all: 0,
      live: 0,
      draft: 0,
      archived: 0,
    }
    for (const c of configs()) {
      counts.all++
      counts[c.status]++
    }
    return counts
  })

  const filteredConfigs = createMemo(() => {
    const status = statusFilter()
    const q = searchQuery().trim().toLowerCase()
    return configs().filter((c) => {
      if (status !== 'all' && c.status !== status) return false
      if (q && !c.name.toLowerCase().includes(q)) return false
      return true
    })
  })

  const hasActiveFilters = () =>
    statusFilter() !== 'all' || searchQuery() !== ''

  const isVerified = () => Boolean(user()?.emailVerifiedAt)
  const access = () => accessState(user())
  const canCreate = () => isVerified() && hasFullAccess(user())

  function createButtonTitle(): string {
    if (!isVerified()) return 'Verify your email first'
    if (!hasFullAccess(user()))
      return 'Your trial has ended, subscribe to create configs.'
    return 'Create a new config'
  }

  function handleCreate() {
    if (!hasFullAccess(user())) {
      navigate('/checkout?tier=pro')
      return
    }
    navigate('/configs/new')
  }

  async function openBillingPortal() {
    try {
      const url = await createPortalSession()
      window.location.href = url
    } catch (err) {
      console.error('[billing] portal failed', err)
    }
  }

  return (
    <div class="bg-steel-50 min-h-screen">
      <main class="mx-auto max-w-7xl px-6 py-12">
        <Show when={user() && !isVerified()}>
          <div class="mb-8">
            <VerifyEmailBanner email={user()?.email ?? ''} />
          </div>
        </Show>

        <Show when={access() === 'trial'}>
          <TrialBanner
            daysLeft={trialDaysRemaining(user())}
            onSubscribe={() => navigate('/checkout?tier=pro')}
          />
        </Show>

        <Show when={access() === 'readonly'}>
          <ReadOnlyBanner onSubscribe={() => navigate('/checkout?tier=pro')} />
        </Show>

        <Loading fallback={null}>
          <Show when={invitationCount() > 0}>
            <PendingInvitationsBanner count={invitationCount()} />
          </Show>
        </Loading>

        {/* Page header */}
        <div class="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div class="flex items-center gap-2.5">
              <p class="tac-label text-steel-500">
                Welcome back, {user()?.username}
              </p>
              <PlanPill access={access()} />
              <Show
                when={hasActiveSubscription(user())}
                fallback={
                  <button
                    type="button"
                    onClick={() => navigate('/checkout?tier=pro')}
                    class="tac-label text-olive-600 transition-colors hover:text-olive-700"
                  >
                    {access() === 'trial' ? 'Subscribe' : 'Subscribe, $4.99/mo'}
                  </button>
                }
              >
                <button
                  type="button"
                  onClick={() => void openBillingPortal()}
                  class="tac-label text-steel-500 hover:text-ink-900 transition-colors"
                >
                  Manage subscription
                </button>
              </Show>
            </div>
            <h1 class="font-display text-ink-900 mt-2 text-4xl font-black tracking-tight uppercase">
              Your configs
            </h1>
            <p class="text-steel-600 mt-2 text-base">
              Every server config you've built, in one place.{' '}
              <a
                href="/collections"
                class="font-medium text-olive-600 hover:text-olive-700 hover:underline"
              >
                Collections →
              </a>
            </p>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              class="border-steel-300 text-steel-700 hover:bg-steel-100 inline-flex items-center justify-center gap-2 border bg-white px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={!isVerified()}
              title={
                isVerified()
                  ? 'Bulk-import serverconfig.json files'
                  : 'Verify your email first'
              }
              onClick={() => setShowImport(true)}
            >
              <Icon
                path={arrowUpTray}
                class="h-4 w-4"
              />
              Import configs
            </button>
            <button
              class="border-steel-300 text-steel-700 hover:bg-steel-100 inline-flex items-center justify-center gap-2 border bg-white px-4 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50"
              type="button"
              disabled={!canCreate()}
              title={
                canCreate()
                  ? "Copy a live server's mods and scenario into a new config"
                  : createButtonTitle()
              }
              onClick={() => setShowCopyFromServer(true)}
            >
              <Icon
                path={serverStack}
                class="h-4 w-4"
              />
              Copy from existing server
            </button>
            <button
              class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-400 inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed"
              type="button"
              disabled={!canCreate()}
              title={createButtonTitle()}
              onClick={handleCreate}
            >
              <Icon
                path={plus}
                class="h-4 w-4"
              />
              New config
            </button>
          </div>
        </div>

        <Errored
          fallback={(err, reset) => {
            const error = err()
            return (
              <ErrorState
                message={error instanceof Error ? error.message : String(error)}
                onRetry={reset}
              />
            )
          }}
        >
          <Loading fallback={<LoadingState />}>
            {/* Toolbar */}
            <div class="border-steel-200 mt-10 space-y-3 border-b pb-4">
              <div class="tac-label text-steel-500">
                <Show
                  when={hasActiveFilters()}
                  fallback={
                    <>
                      <span class="text-ink-900">{configs().length}</span>
                      {configs().length === 1 ? ' config' : ' configs'}
                    </>
                  }
                >
                  <span class="text-ink-900">{filteredConfigs().length}</span>
                  {' / '}
                  <span>{configs().length}</span>
                  {configs().length === 1 ? ' config' : ' configs'}
                </Show>
              </div>
              <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <StatusFilterTabs
                  value={statusFilter()}
                  onChange={setStatusFilter}
                  counts={statusCounts()}
                />
                <SearchInput
                  value={searchQuery()}
                  onInput={setSearchQuery}
                />
              </div>
            </div>

            <Show
              when={configs().length > 0}
              fallback={<EmptyState canCreate={canCreate()} />}
            >
              <Show
                when={filteredConfigs().length > 0}
                fallback={
                  <NoMatchesState
                    onClear={() => {
                      setStatusFilter('all')
                      setSearchQuery('')
                    }}
                  />
                }
              >
                <ListView
                  configs={filteredConfigs()}
                  onDeleted={() => void refresh(configs)}
                />
              </Show>
            </Show>
          </Loading>
        </Errored>
      </main>

      <Show when={showImport()}>
        <ImportConfigsModal
          onClose={() => setShowImport(false)}
          onImported={() => void refresh(configs)}
        />
      </Show>

      <Show when={showCopyFromServer()}>
        <CopyFromServerModal onClose={() => setShowCopyFromServer(false)} />
      </Show>
    </div>
  )
}

function StatusFilterTabs(props: {
  value: StatusFilter
  onChange: Setter<StatusFilter>
  counts: Record<StatusFilter, number>
}) {
  const tabs: Array<{ value: StatusFilter; label: string }> = [
    { value: 'all', label: 'All' },
    { value: 'live', label: 'Live' },
    { value: 'draft', label: 'Draft' },
    { value: 'archived', label: 'Archived' },
  ]
  return (
    <div class="flex flex-wrap gap-1.5">
      <For each={tabs}>
        {(tab) => {
          const isActive = () => props.value === tab.value
          return (
            <button
              type="button"
              onClick={() => props.onChange(tab.value)}
              class={`tac-label inline-flex items-center gap-2 border px-3 py-1.5 transition-colors ${
                isActive()
                  ? 'border-ink-900 bg-ink-900 text-white'
                  : 'border-steel-300 text-steel-700 hover:bg-steel-100 bg-white'
              }`}
            >
              {tab.label}
              <span
                class={`font-mono ${
                  isActive() ? 'text-steel-300' : 'text-steel-400'
                }`}
              >
                {props.counts[tab.value]}
              </span>
            </button>
          )
        }}
      </For>
    </div>
  )
}

function SearchInput(props: { value: string; onInput: Setter<string> }) {
  return (
    <div class="relative w-full sm:w-64">
      <Icon
        path={magnifyingGlass}
        class="text-steel-400 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
      />
      <input
        type="text"
        placeholder="Search by name..."
        value={props.value}
        onInput={(e) => props.onInput(e.currentTarget.value)}
        class="border-steel-300 text-ink-900 placeholder-steel-400 w-full rounded-none border bg-white py-2 pr-8 pl-9 text-sm focus:border-olive-600 focus:outline-none"
      />
      <Show when={props.value !== ''}>
        <button
          type="button"
          onClick={() => props.onInput('')}
          class="text-steel-400 hover:bg-steel-100 hover:text-ink-900 absolute top-1/2 right-2 -translate-y-1/2 p-1"
          aria-label="Clear search"
        >
          <Icon
            path={xMark}
            class="h-3.5 w-3.5"
          />
        </button>
      </Show>
    </div>
  )
}

function ListView(props: { configs: SavedConfig[]; onDeleted: () => void }) {
  return (
    <div class="border-steel-200 mt-6 overflow-hidden border">
      {/* Column header */}
      <div class="tac-label border-steel-200 bg-steel-100 text-steel-500 hidden border-b px-6 py-3 sm:grid sm:grid-cols-12 sm:gap-4">
        <div class="sm:col-span-5 lg:col-span-4">Config</div>
        <div class="sm:col-span-2">Players</div>
        <div class="sm:col-span-1">Mods</div>
        <div class="hidden lg:col-span-2 lg:block">Platform</div>
        <div class="hidden lg:col-span-1 lg:block">Edited</div>
        <div class="sm:col-span-2 lg:col-span-1">Status</div>
        <div class="text-right sm:col-span-2 lg:col-span-1">Actions</div>
      </div>

      {/* Rows */}
      <ul class="divide-steel-200 divide-y bg-white">
        <For each={props.configs}>
          {(config) => (
            <ListRow
              config={config}
              onDeleted={props.onDeleted}
            />
          )}
        </For>
      </ul>
    </div>
  )
}

function ListRow(props: { config: SavedConfig; onDeleted: () => void }) {
  const navigate = useNavigate()
  return (
    <li
      class="hover:bg-steel-50 grid cursor-pointer grid-cols-12 items-center gap-4 px-6 py-4 transition-colors"
      onClick={() => navigate(`/configs/${props.config.id}`)}
    >
      {/* Config name + scenario path */}
      <div class="col-span-12 flex items-center gap-3 sm:col-span-5 lg:col-span-4">
        <div class="bg-steel-100 text-steel-600 flex h-9 w-9 shrink-0 items-center justify-center">
          <Icon
            path={serverStack}
            class="h-5 w-5"
          />
        </div>
        <div class="min-w-0">
          <div class="text-ink-900 truncate text-sm font-semibold">
            {props.config.name}
          </div>
          <div class="text-steel-500 truncate font-mono text-xs">
            {props.config.scenario} ·{' '}
            <span class="text-steel-400">{props.config.scenarioPath}</span>
          </div>
        </div>
      </div>

      {/* Players */}
      <div class="col-span-4 sm:col-span-2">
        <div class="tac-label text-steel-500 sm:hidden">Players</div>
        <div class="text-ink-900 mt-1 flex items-center gap-1.5 font-mono text-sm sm:mt-0">
          <Icon
            path={userGroup}
            class="text-steel-400 h-4 w-4"
          />
          {props.config.maxPlayers}
        </div>
      </div>

      {/* Mods */}
      <div class="col-span-4 sm:col-span-1">
        <div class="tac-label text-steel-500 sm:hidden">Mods</div>
        <div class="text-ink-900 mt-1 flex items-center gap-1.5 font-mono text-sm sm:mt-0">
          <Icon
            path={puzzlePiece}
            class="text-steel-400 h-4 w-4"
          />
          {props.config.modCount}
        </div>
      </div>

      {/* Platform, hidden until lg to free space at intermediate widths */}
      <div class="hidden lg:col-span-2 lg:block">
        <PlatformBadge crossPlatform={props.config.crossPlatform} />
      </div>

      {/* Edited, hidden until lg */}
      <div class="hidden lg:col-span-1 lg:block">
        <div class="text-steel-500 font-mono text-xs whitespace-nowrap">
          {props.config.lastEdited}
        </div>
      </div>

      {/* Status */}
      <div class="col-span-6 flex sm:col-span-2 lg:col-span-1">
        <StatusBadge status={props.config.status} />
      </div>

      {/* Actions */}
      <div class="col-span-6 flex justify-end gap-1.5 sm:col-span-2 lg:col-span-1">
        <DuplicateConfigButton config={props.config} />
        <CopyConfigButton config={props.config} />
        <DeleteConfigButton
          config={props.config}
          onDeleted={props.onDeleted}
        />
      </div>
    </li>
  )
}

function DeleteConfigButton(props: {
  config: SavedConfig
  onDeleted: () => void
}) {
  const [busy, setBusy] = createSignal(false)

  async function handleDelete(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    if (
      !window.confirm(`Delete "${props.config.name}"? This can't be undone.`)
    ) {
      return
    }
    setBusy(true)
    try {
      await deleteConfig(props.config.id)
      props.onDeleted()
    } catch (err) {
      console.error('[home] delete failed', err)
      alert(err instanceof Error ? err.message : 'Could not delete config.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleDelete(e)}
      disabled={busy()}
      title="Delete config"
      aria-label={`Delete ${props.config.name}`}
      class="text-steel-600 inline-flex h-8 w-8 items-center justify-center bg-white transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon
        path={trash}
        class="h-4 w-4"
      />
    </button>
  )
}

function CopyConfigButton(props: { config: SavedConfig }) {
  const [busy, setBusy] = createSignal(false)
  const [copied, setCopied] = createSignal(false)

  async function handleCopy(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    setBusy(true)
    try {
      // Summary row doesn't include the full serverConfig, so fetch the
      // detail and copy the real JSON.
      const detail = await getConfig(props.config.id)
      const json = JSON.stringify(detail.config, null, 2)
      await navigator.clipboard.writeText(json)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('[home] copy json failed', err)
      alert(err instanceof Error ? err.message : 'Could not copy JSON.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      disabled={busy()}
      title={copied() ? 'Copied!' : 'Copy serverconfig.json'}
      aria-label={`Copy ${props.config.name} as JSON`}
      class={`inline-flex h-8 w-8 items-center justify-center transition-colors disabled:cursor-not-allowed ${
        copied()
          ? 'bg-olive-100 text-olive-700'
          : 'text-steel-600 hover:bg-steel-100 hover:text-ink-900 bg-white'
      }`}
    >
      <Icon
        path={copied() ? check : clipboard}
        class="h-4 w-4"
      />
    </button>
  )
}

function DuplicateConfigButton(props: { config: SavedConfig }) {
  const navigate = useNavigate()
  const [busy, setBusy] = createSignal(false)

  async function handleDuplicate(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    setBusy(true)
    try {
      // Server-side copy: "<name> (copy)", draft status, always lands in
      // the personal library. Then jump straight into the new config.
      const created = await duplicateConfig(props.config.id)
      navigate(`/configs/${created.id}`)
    } catch (err) {
      console.error('[home] duplicate failed', err)
      alert(err instanceof Error ? err.message : 'Could not duplicate config.')
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleDuplicate(e)}
      disabled={busy()}
      title="Duplicate as new config"
      aria-label={`Duplicate ${props.config.name} as a new config`}
      class="text-steel-600 hover:bg-steel-100 hover:text-ink-900 inline-flex h-8 w-8 items-center justify-center bg-white transition-colors disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Show
        when={!busy()}
        fallback={
          <span class="border-steel-500 inline-block h-3.5 w-3.5 animate-spin rounded-none border-2 border-t-transparent" />
        }
      >
        <Icon
          path={documentDuplicate}
          class="h-4 w-4"
        />
      </Show>
    </button>
  )
}

function PlatformBadge(props: { crossPlatform: boolean }) {
  return (
    <span class="tac-label border-steel-300 text-steel-600 inline-flex items-center gap-1 border px-2 py-0.5">
      <Icon
        path={globeAlt}
        class="text-steel-400 h-3 w-3"
      />
      {props.crossPlatform ? 'PC + Console' : 'PC'}
    </span>
  )
}

function PendingInvitationsBanner(props: { count: number }) {
  const label = () =>
    props.count === 1
      ? 'You have 1 pending collection invitation'
      : `You have ${props.count} pending collection invitations`
  return (
    <a
      href="/collections"
      class="border-steel-200 text-ink-900 hover:bg-steel-50 mb-8 flex items-center gap-3 border border-l-2 border-l-olive-600 bg-white px-5 py-4 text-sm transition-colors"
    >
      <div class="bg-steel-100 text-steel-600 flex h-9 w-9 shrink-0 items-center justify-center">
        <Icon
          path={envelope}
          class="h-5 w-5"
        />
      </div>
      <div class="flex flex-1 flex-wrap items-center justify-between gap-2">
        <p class="font-semibold">{label()}</p>
        <span class="tac-label text-olive-600">Review →</span>
      </div>
    </a>
  )
}

function TrialBanner(props: { daysLeft: number; onSubscribe: () => void }) {
  const label = () => {
    const d = props.daysLeft
    if (d <= 0) return 'Last day of your free trial.'
    if (d === 1) return '1 day left in your free trial.'
    return `${d} days left in your free trial.`
  }
  return (
    <div class="border-steel-200 text-ink-900 mb-8 flex flex-col gap-3 border border-l-2 border-l-olive-600 bg-white px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="tac-label text-olive-600">Free trial</p>
        <p class="mt-1.5 font-semibold">{label()}</p>
        <p class="text-steel-600 mt-0.5 text-xs">
          You have full access during the trial. Subscribe for $4.99/mo to keep
          creating and editing after it ends, no card needed until you do.
        </p>
      </div>
      <button
        type="button"
        onClick={props.onSubscribe}
        class="bg-ink-900 hover:bg-ink-800 self-start px-3 py-1.5 text-xs font-medium text-white transition-colors sm:self-auto"
      >
        Subscribe
      </button>
    </div>
  )
}

function ReadOnlyBanner(props: { onSubscribe: () => void }) {
  return (
    <div class="border-steel-200 border-l-brass-500 text-ink-900 mb-8 flex flex-col gap-3 border border-l-2 bg-white px-5 py-4 text-sm sm:flex-row sm:items-center sm:justify-between">
      <div>
        <p class="tac-label text-brass-600">Read-only</p>
        <p class="mt-1.5 font-semibold">Your free trial has ended.</p>
        <p class="text-steel-600 mt-0.5 text-xs">
          Your configs are safe, you can still view, copy, and download them.
          Subscribe for $4.99/mo to create and edit again.
        </p>
      </div>
      <button
        type="button"
        onClick={props.onSubscribe}
        class="bg-ink-900 hover:bg-ink-800 self-start px-3 py-1.5 text-xs font-medium text-white transition-colors sm:self-auto"
      >
        Subscribe, $4.99/mo
      </button>
    </div>
  )
}

function StatusBadge(props: { status: ConfigStatus }) {
  const styles: Record<ConfigStatus, string> = {
    live: 'border-olive-600 text-olive-700',
    draft: 'border-steel-300 text-steel-600',
    archived: 'border-steel-200 text-steel-400',
  }
  return (
    <span
      class={`tac-label inline-flex items-center border px-2 py-0.5 whitespace-nowrap ${styles[props.status]}`}
    >
      {props.status === 'live' && 'Live'}
      {props.status === 'draft' && 'Draft'}
      {props.status === 'archived' && 'Archived'}
    </span>
  )
}

function NoMatchesState(props: { onClear: () => void }) {
  return (
    <div class="border-steel-300 mt-12 border border-dashed bg-white p-12 text-center">
      <div class="bg-steel-100 text-steel-500 mx-auto flex h-12 w-12 items-center justify-center">
        <Icon
          path={magnifyingGlass}
          class="h-6 w-6"
        />
      </div>
      <h2 class="font-display text-ink-900 mt-5 text-lg font-bold tracking-tight uppercase">
        No configs match
      </h2>
      <p class="text-steel-600 mx-auto mt-2 max-w-sm text-sm">
        Try a different status or search term.
      </p>
      <button
        type="button"
        onClick={() => props.onClear()}
        class="border-steel-300 text-steel-700 hover:bg-steel-100 mt-6 inline-flex items-center gap-2 border bg-white px-5 py-2.5 text-sm font-medium transition-colors"
      >
        Clear filters
      </button>
    </div>
  )
}

function PlanPill(props: { access: AccessState }) {
  return (
    <Switch fallback={null}>
      <Match when={props.access === 'subscribed'}>
        <span class="tac-label inline-flex items-center border border-olive-600 px-2 py-0.5 text-olive-700">
          Pro
        </span>
      </Match>
      <Match when={props.access === 'trial'}>
        <span class="tac-label border-steel-400 text-steel-600 inline-flex items-center border px-2 py-0.5">
          Trial
        </span>
      </Match>
    </Switch>
  )
}

function EmptyState(props: { canCreate: boolean }) {
  const navigate = useNavigate()
  return (
    <div class="border-steel-300 mt-12 border border-dashed bg-white p-12 text-center">
      <div class="bg-steel-100 text-steel-500 mx-auto flex h-12 w-12 items-center justify-center">
        <Icon
          path={documentDuplicate}
          class="h-6 w-6"
        />
      </div>
      <h2 class="font-display text-ink-900 mt-5 text-lg font-bold tracking-tight uppercase">
        No configs yet
      </h2>
      <p class="text-steel-600 mx-auto mt-2 max-w-sm text-sm">
        Save your first Reforger server config and it'll show up here. Build
        once, reuse forever.
      </p>
      <button
        class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-400 mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white transition-colors disabled:cursor-not-allowed"
        type="button"
        disabled={!props.canCreate}
        title={
          props.canCreate
            ? 'Create your first config'
            : 'Verify your email first'
        }
        onClick={() => navigate('/configs/new')}
      >
        <Icon
          path={plus}
          class="h-4 w-4"
        />
        Create your first config
      </button>
    </div>
  )
}

function LoadingState() {
  return (
    <div class="border-steel-200 mt-6 border">
      <div class="tac-label border-steel-200 bg-steel-100 text-steel-500 border-b px-6 py-3">
        Loading…
      </div>
      <div class="divide-steel-200 divide-y bg-white">
        <For each={[0, 1, 2]}>
          {() => (
            <div class="flex items-center gap-3 px-6 py-4">
              <div class="bg-steel-100 h-9 w-9 shrink-0" />
              <div class="bg-steel-100 h-3 w-48" />
            </div>
          )}
        </For>
      </div>
    </div>
  )
}

function ErrorState(props: { onRetry: () => void; message?: string }) {
  return (
    <div class="border-steel-200 mt-12 border border-l-2 border-l-red-600 bg-white p-8 text-center">
      <p class="tac-label text-red-700">Connection error</p>
      <h2 class="font-display text-ink-900 mt-2 text-lg font-bold tracking-tight uppercase">
        Couldn't load your configs
      </h2>
      <p class="text-steel-600 mx-auto mt-2 max-w-sm text-sm">
        {props.message ||
          "The server didn't respond. Check your connection and try again."}
      </p>
      <button
        type="button"
        onClick={() => props.onRetry()}
        class="bg-ink-900 hover:bg-ink-800 mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white transition-colors"
      >
        <Icon
          path={arrowPath}
          class="h-4 w-4"
        />
        Retry
      </button>
    </div>
  )
}
