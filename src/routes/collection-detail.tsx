import { A, useNavigate, useParams } from '@solidjs/router'
import { createResource, createSignal, For, Show } from 'solid-js'
import { Icon } from 'solid-heroicons'
import {
  arrowLeft,
  chevronRight,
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
} from 'solid-heroicons/outline'

import type { CollectionConfig } from '../api/services/collections.service'
import {
  deleteCollection,
  getCollection,
  inviteMember,
  removeMember,
} from '../api/services/collections.service'
import {
  deleteConfig,
  duplicateConfig,
  getConfig,
  relativeTime,
  scenarioLabel,
  scenarioPath,
} from '../api/services/configs.service'
import { useAuth } from '../contexts/auth-context'

export function CollectionDetailPage() {
  const { user } = useAuth()
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [resource, { refetch }] = createResource(
    () => params.id,
    async (id) => {
      try {
        return await getCollection(id)
      } catch {
        return null
      }
    },
  )

  const [inviteValue, setInviteValue] = createSignal('')
  const [inviting, setInviting] = createSignal(false)
  const [inviteError, setInviteError] = createSignal<string | undefined>()
  const [inviteSuccess, setInviteSuccess] = createSignal<string | undefined>()
  const [memberSearch, setMemberSearch] = createSignal('')

  async function handleInvite(e: SubmitEvent) {
    e.preventDefault()
    if (inviting() || inviteValue().trim() === '') return
    setInviting(true)
    setInviteError(undefined)
    setInviteSuccess(undefined)
    try {
      await inviteMember(params.id, inviteValue().trim())
      setInviteValue('')
      setInviteSuccess('Invitation sent — they need to accept.')
      await refetch()
    } catch (err) {
      setInviteError(err instanceof Error ? err.message : 'Could not invite.')
    } finally {
      setInviting(false)
      setTimeout(() => setInviteSuccess(undefined), 4000)
    }
  }

  async function handleRemoveMember(userId: string) {
    if (!confirm('Remove this member from the collection?')) return
    try {
      await removeMember(params.id, userId)
      await refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not remove member.')
    }
  }

  async function handleDeleteCollection() {
    if (
      !confirm(
        'Delete this collection? Configs in it will become personal configs of their original creators.',
      )
    )
      return
    try {
      await deleteCollection(params.id)
      navigate('/collections')
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete.')
    }
  }

  return (
    <div class="min-h-screen bg-white">
      <Show
        when={!resource.loading}
        fallback={
          <div class="mx-auto max-w-md px-6 py-24 text-center text-sm text-gray-500">
            Loading collection…
          </div>
        }
      >
        <Show
          when={resource()}
          fallback={
            <div class="mx-auto max-w-md px-6 py-24 text-center">
              <h1 class="text-2xl font-semibold text-gray-900">
                Collection not found
              </h1>
              <button
                type="button"
                onClick={() => navigate('/collections')}
                class="mt-6 inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white"
              >
                <Icon
                  path={arrowLeft}
                  class="h-4 w-4"
                />
                Back to collections
              </button>
            </div>
          }
        >
          {(c) => {
            const collection = c()
            const isOwner = () => collection.role === 'owner'
            const isPaid = () => user()?.subscriptionTier === 'pro'

            return (
              <main class="mx-auto max-w-5xl px-6 py-12">
                {/* Breadcrumb */}
                <div class="flex items-center gap-2 text-sm text-gray-500">
                  <A
                    href="/collections"
                    class="hover:text-gray-900"
                  >
                    Collections
                  </A>
                  <Icon
                    path={chevronRight}
                    class="h-3.5 w-3.5"
                  />
                  <span class="font-medium text-gray-900">{collection.name}</span>
                </div>

                {/* Header */}
                <div class="mt-3 flex items-start justify-between gap-4">
                  <div>
                    <h1 class="text-3xl font-semibold tracking-tight text-gray-900">
                      {collection.name}
                    </h1>
                    <Show when={collection.description}>
                      <p class="mt-2 max-w-2xl text-base text-gray-600">
                        {collection.description}
                      </p>
                    </Show>
                  </div>
                  <Show when={isOwner()}>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCollection()}
                      class="rounded-full border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                    >
                      Delete collection
                    </button>
                  </Show>
                </div>

                {/* Configs */}
                <section class="mt-10">
                  <h2 class="mb-3 flex items-center justify-between text-sm font-semibold tracking-wide text-gray-500 uppercase">
                    <span>Configs in this collection</span>
                    <span>{collection.configs.length}</span>
                  </h2>
                  <Show
                    when={collection.configs.length > 0}
                    fallback={
                      <div class="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-8 text-center text-sm text-gray-600">
                        <Show
                          when={isPaid()}
                          fallback={
                            <span>
                              No configs yet. Pro members can create configs
                              directly in this collection or move existing
                              ones in.
                            </span>
                          }
                        >
                          No configs yet. Open one of your personal configs at{' '}
                          <A
                            href="/home"
                            class="font-medium text-gray-900 hover:underline"
                          >
                            /home
                          </A>{' '}
                          and use the "Move to collection" picker to share it
                          here.
                        </Show>
                      </div>
                    }
                  >
                    <CollectionConfigsTable
                      configs={collection.configs}
                      canDelete={isOwner()}
                      onDeleted={() => void refetch()}
                    />
                  </Show>
                </section>

                {/* Members */}
                <section class="mt-10">
                  <h2 class="mb-3 text-sm font-semibold tracking-wide text-gray-500 uppercase">
                    Members ({collection.members.length})
                  </h2>
                  <Show when={collection.members.length > 5}>
                    <div class="mb-3 relative w-full sm:w-64">
                      <Icon
                        path={magnifyingGlass}
                        class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-gray-400"
                      />
                      <input
                        type="text"
                        placeholder="Search by username..."
                        value={memberSearch()}
                        onInput={(e) => setMemberSearch(e.currentTarget.value)}
                        class="w-full rounded-full border border-gray-200 bg-white py-2 pr-8 pl-9 text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none"
                      />
                      <Show when={memberSearch() !== ''}>
                        <button
                          type="button"
                          onClick={() => setMemberSearch('')}
                          class="absolute top-1/2 right-2 -translate-y-1/2 rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                          aria-label="Clear search"
                        >
                          <Icon
                            path={xMark}
                            class="h-3.5 w-3.5"
                          />
                        </button>
                      </Show>
                    </div>
                  </Show>
                  <ul class="divide-y divide-gray-100 overflow-hidden rounded-2xl border border-gray-200">
                    <For
                      each={collection.members.filter((m) => {
                        const q = memberSearch().trim().toLowerCase()
                        if (q === '') return true
                        return m.username.toLowerCase().includes(q)
                      })}
                    >
                      {(m) => (
                        <li class="flex items-center justify-between gap-3 px-5 py-3">
                          <div class="min-w-0">
                            <div class="flex items-center gap-2">
                              <span class="truncate text-sm font-medium text-gray-900">
                                {m.username}
                              </span>
                              <Show when={m.userId === collection.ownerId}>
                                <span class="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase">
                                  Owner
                                </span>
                              </Show>
                              <Show when={!m.canEdit && m.userId !== collection.ownerId}>
                                <span class="inline-flex items-center rounded-full bg-gray-100 px-2 py-0.5 text-[10px] font-medium tracking-wide text-gray-600 uppercase">
                                  Read-only
                                </span>
                              </Show>
                            </div>
                          </div>
                          <Show when={isOwner() && m.userId !== collection.ownerId}>
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.userId)}
                              title="Remove member"
                              class="inline-flex h-7 w-7 items-center justify-center rounded-full text-gray-400 hover:bg-red-50 hover:text-red-700"
                            >
                              <Icon
                                path={xMark}
                                class="h-4 w-4"
                              />
                            </button>
                          </Show>
                        </li>
                      )}
                    </For>
                  </ul>
                </section>

                {/* Pending invitations (owner only) */}
                <Show when={isOwner() && collection.pendingInvites.length > 0}>
                  <section class="mt-10">
                    <h2 class="mb-3 text-sm font-semibold tracking-wide text-gray-500 uppercase">
                      Pending invitations ({collection.pendingInvites.length})
                    </h2>
                    <ul class="divide-y divide-amber-100 overflow-hidden rounded-2xl border border-amber-200 bg-amber-50">
                      <For each={collection.pendingInvites}>
                        {(p) => (
                          <li class="flex items-center justify-between gap-3 px-5 py-3">
                            <div class="flex items-center gap-3">
                              <Icon
                                path={envelope}
                                class="h-4 w-4 text-amber-700"
                              />
                              <div>
                                <div class="text-sm font-medium text-amber-900">
                                  {p.username}
                                </div>
                                <div class="text-xs text-amber-800">
                                  waiting for them to accept
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(p.userId)}
                              title="Cancel invitation"
                              class="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
                            >
                              Cancel
                            </button>
                          </li>
                        )}
                      </For>
                    </ul>
                  </section>
                </Show>

                {/* Invite form (owner only) */}
                <Show when={isOwner()}>
                  <section class="mt-10">
                    <h2 class="mb-3 text-sm font-semibold tracking-wide text-gray-500 uppercase">
                      Invite someone
                    </h2>
                    <form
                      onSubmit={handleInvite}
                      class="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                    >
                      <div class="flex gap-2">
                        <input
                          type="text"
                          value={inviteValue()}
                          onInput={(e) => {
                            setInviteValue(e.currentTarget.value)
                            setInviteError(undefined)
                          }}
                          placeholder="username"
                          class="w-full rounded-full border border-gray-200 bg-white px-4 py-2 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={
                            inviting() || inviteValue().trim() === ''
                          }
                          class="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Icon
                            path={plus}
                            class="h-3.5 w-3.5"
                          />
                          {inviting() ? 'Sending…' : 'Send invite'}
                        </button>
                      </div>
                      <p class="mt-2 text-xs text-gray-500">
                        Only Pro accounts can be invited. They'll see the
                        invitation on their /collections page and have to
                        accept before they join.
                      </p>
                      <Show when={inviteError()}>
                        <p class="mt-2 text-sm text-red-600">
                          ⚠ {inviteError()}
                        </p>
                      </Show>
                      <Show when={inviteSuccess()}>
                        <p class="mt-2 inline-flex items-center gap-1 text-sm text-emerald-700">
                          <Icon
                            path={check}
                            class="h-3.5 w-3.5"
                          />
                          {inviteSuccess()}
                        </p>
                      </Show>
                    </form>
                  </section>
                </Show>
              </main>
            )
          }}
        </Show>
      </Show>
    </div>
  )
}

/* ===========================================================
 * Configs table — mirrors the look of /home so users feel at
 * home moving between their personal library and a collection.
 * =========================================================== */

function CollectionConfigsTable(props: {
  configs: CollectionConfig[]
  canDelete: boolean
  onDeleted: () => void
}) {
  return (
    <div class="overflow-hidden rounded-2xl border border-gray-200">
      {/* Column header */}
      <div class="hidden border-b border-gray-100 bg-gray-50 px-6 py-3 text-xs font-medium text-gray-500 uppercase sm:grid sm:grid-cols-12 sm:gap-4">
        <div class="sm:col-span-5 lg:col-span-4">Config</div>
        <div class="sm:col-span-2">Players</div>
        <div class="sm:col-span-1">Mods</div>
        <div class="hidden lg:col-span-2 lg:block">Platform</div>
        <div class="hidden lg:col-span-2 lg:block">Last edited</div>
        <div class="text-right sm:col-span-5 lg:col-span-1">Actions</div>
      </div>

      {/* Rows */}
      <ul class="divide-y divide-gray-100 bg-white">
        <For each={props.configs}>
          {(cfg) => (
            <CollectionConfigRow
              config={cfg}
              canDelete={props.canDelete}
              onDeleted={props.onDeleted}
            />
          )}
        </For>
      </ul>
    </div>
  )
}

function CollectionConfigRow(props: {
  config: CollectionConfig
  canDelete: boolean
  onDeleted: () => void
}) {
  const navigate = useNavigate()
  const cfg = () => props.config
  const scenarioName = () => scenarioLabel(cfg().scenarioId)
  const scenarioFullPath = () => scenarioPath(cfg().scenarioId)
  return (
    <li
      class="grid cursor-pointer grid-cols-12 items-center gap-4 px-6 py-4 hover:bg-gray-50"
      onClick={() => navigate(`/configs/${cfg().id}`)}
    >
      {/* Config name + scenario path */}
      <div class="col-span-12 flex items-center gap-3 sm:col-span-5 lg:col-span-4">
        <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700">
          <Icon
            path={serverStack}
            class="h-5 w-5"
          />
        </div>
        <div class="min-w-0">
          <div class="truncate text-sm font-semibold text-gray-900">
            {cfg().name}
          </div>
          <div class="truncate font-mono text-xs text-gray-500">
            <Show when={cfg().scenarioId} fallback={<span>—</span>}>
              {scenarioName()}
              {' · '}
              <span class="text-gray-400">{scenarioFullPath()}</span>
            </Show>
          </div>
        </div>
      </div>

      {/* Players */}
      <div class="col-span-4 sm:col-span-2">
        <div class="text-xs font-medium text-gray-500 sm:hidden">Players</div>
        <div class="flex items-center gap-1.5 text-sm text-gray-900">
          <Icon
            path={userGroup}
            class="h-4 w-4 text-gray-400"
          />
          {cfg().maxPlayers}
        </div>
      </div>

      {/* Mods */}
      <div class="col-span-4 sm:col-span-1">
        <div class="text-xs font-medium text-gray-500 sm:hidden">Mods</div>
        <div class="flex items-center gap-1.5 text-sm text-gray-900">
          <Icon
            path={puzzlePiece}
            class="h-4 w-4 text-gray-400"
          />
          {cfg().modCount}
        </div>
      </div>

      {/* Platform — hidden until lg to match /home */}
      <div class="hidden lg:col-span-2 lg:block">
        <span class="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs font-medium text-gray-700">
          <Icon
            path={globeAlt}
            class="h-3 w-3 text-gray-400"
          />
          {cfg().crossPlatform ? 'PC + Console' : 'PC'}
        </span>
      </div>

      {/* Last edited — relative time + username */}
      <div class="hidden lg:col-span-2 lg:block">
        <div class="text-sm whitespace-nowrap text-gray-700">
          {relativeTime(cfg().updatedAt)}
        </div>
        <div class="truncate text-xs text-gray-500">
          by {cfg().lastEditorUsername}
        </div>
      </div>

      {/* Actions */}
      <div class="col-span-12 flex justify-end gap-1.5 sm:col-span-5 lg:col-span-1">
        <CopyJsonButton config={cfg()} />
        <CopyToPersonalButton config={cfg()} />
        <Show when={props.canDelete}>
          <DeleteCollectionConfigButton
            config={cfg()}
            onDeleted={props.onDeleted}
          />
        </Show>
      </div>
    </li>
  )
}

function DeleteCollectionConfigButton(props: {
  config: CollectionConfig
  onDeleted: () => void
}) {
  const [busy, setBusy] = createSignal(false)

  async function handleDelete(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    if (
      !window.confirm(
        `Delete "${props.config.name}"? This can't be undone.`,
      )
    ) {
      return
    }
    setBusy(true)
    try {
      await deleteConfig(props.config.id)
      props.onDeleted()
    } catch (err) {
      console.error('[collection] delete config failed', err)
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
      class="inline-flex h-8 w-8 items-center justify-center rounded-full border border-gray-200 bg-white text-gray-600 transition-colors hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Icon
        path={trash}
        class="h-4 w-4"
      />
    </button>
  )
}

function CopyJsonButton(props: { config: CollectionConfig }) {
  const [busy, setBusy] = createSignal(false)
  const [copied, setCopied] = createSignal(false)

  async function handleCopy(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    setBusy(true)
    try {
      // Summary row doesn't include the full serverConfig, so fetch the
      // detail and copy the real JSON (not a mocked shape).
      const detail = await getConfig(props.config.id)
      const json = JSON.stringify(detail.config, null, 2)
      await navigator.clipboard.writeText(json)
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('[collection] copy json failed', err)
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
      class={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed ${
        copied()
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      <Icon
        path={copied() ? check : clipboard}
        class="h-4 w-4"
      />
    </button>
  )
}

function CopyToPersonalButton(props: { config: CollectionConfig }) {
  const navigate = useNavigate()
  const [busy, setBusy] = createSignal(false)
  const [copied, setCopied] = createSignal(false)

  async function handleCopy(e: MouseEvent) {
    e.stopPropagation()
    if (busy()) return
    setBusy(true)
    try {
      const created = await duplicateConfig(props.config.id)
      setCopied(true)
      // Brief affordance, then jump to the new personal config.
      setTimeout(() => navigate(`/configs/${created.id}`), 600)
    } catch (err) {
      console.error('[collection] copy to personal failed', err)
      alert(
        err instanceof Error ? err.message : 'Could not copy config.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <button
      type="button"
      onClick={(e) => void handleCopy(e)}
      disabled={busy()}
      title={
        copied()
          ? 'Copied to your personal library!'
          : 'Copy to my personal library'
      }
      aria-label={`Copy ${props.config.name} to your personal library`}
      class={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors disabled:cursor-not-allowed ${
        copied()
          ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
          : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50 hover:text-gray-900'
      }`}
    >
      <Icon
        path={copied() ? check : documentDuplicate}
        class="h-4 w-4"
      />
    </button>
  )
}
