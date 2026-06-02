import { A, useNavigate, useParams } from '@solidjs/router'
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
import { createResource, createSignal, For, Show } from 'solid-js'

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
import { hasFullAccess } from '../utils/access'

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
      setInviteSuccess('Invitation sent, they need to accept.')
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
    <div class="bg-steel-50 min-h-screen">
      <Show
        when={!resource.loading}
        fallback={
          <div class="text-steel-500 mx-auto max-w-md px-6 py-24 text-center font-mono text-sm">
            Loading collection…
          </div>
        }
      >
        <Show
          when={resource()}
          fallback={
            <div class="mx-auto max-w-md px-6 py-24 text-center">
              <h1 class="text-ink-900 text-2xl font-bold tracking-tight">
                Collection not found
              </h1>
              <button
                type="button"
                onClick={() => navigate('/collections')}
                class="bg-ink-900 hover:bg-ink-800 mt-6 inline-flex items-center gap-2 rounded-none px-5 py-2.5 text-sm font-semibold text-white"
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
            const isPaid = () => hasFullAccess(user())

            return (
              <main class="mx-auto max-w-5xl px-6 py-12">
                {/* Breadcrumb */}
                <div class="text-steel-500 flex items-center gap-2 font-mono text-xs">
                  <A
                    href="/collections"
                    class="hover:text-ink-900"
                  >
                    Collections
                  </A>
                  <Icon
                    path={chevronRight}
                    class="h-3.5 w-3.5"
                  />
                  <span class="text-ink-900">{collection.name}</span>
                </div>

                {/* Header */}
                <div class="mt-3 flex items-start justify-between gap-4">
                  <div>
                    <h1 class="text-ink-900 text-3xl font-extrabold tracking-tight uppercase">
                      {collection.name}
                    </h1>
                    <Show when={collection.description}>
                      <p class="text-steel-600 mt-2 max-w-2xl text-base">
                        {collection.description}
                      </p>
                    </Show>
                  </div>
                  <Show when={isOwner()}>
                    <button
                      type="button"
                      onClick={() => void handleDeleteCollection()}
                      class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-3 py-1.5 text-xs font-semibold hover:text-red-700"
                    >
                      Delete collection
                    </button>
                  </Show>
                </div>

                {/* Configs */}
                <section class="mt-10">
                  <h2 class="tac-label border-steel-200 text-steel-500 mb-3 flex items-center justify-between border-b pb-2">
                    <span>Configs in this collection</span>
                    <span class="text-ink-900">
                      {collection.configs.length}
                    </span>
                  </h2>
                  <Show
                    when={collection.configs.length > 0}
                    fallback={
                      <div class="border-steel-300 text-steel-600 rounded-sm border border-dashed bg-white p-8 text-center text-sm">
                        <Show
                          when={isPaid()}
                          fallback={
                            <span>
                              No configs yet. Pro members can create configs
                              directly in this collection or move existing ones
                              in.
                            </span>
                          }
                        >
                          No configs yet. Open one of your personal configs at{' '}
                          <A
                            href="/home"
                            class="font-semibold text-olive-600 hover:underline"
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
                  <h2 class="tac-label border-steel-200 text-steel-500 mb-3 border-b pb-2">
                    Members ({collection.members.length})
                  </h2>
                  <Show when={collection.members.length > 5}>
                    <div class="relative mb-3 w-full sm:w-64">
                      <Icon
                        path={magnifyingGlass}
                        class="text-steel-400 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
                      />
                      <input
                        type="text"
                        placeholder="Search by username..."
                        value={memberSearch()}
                        onInput={(e) => setMemberSearch(e.currentTarget.value)}
                        class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-sm border bg-white py-2 pr-8 pl-9 text-sm focus:outline-none"
                      />
                      <Show when={memberSearch() !== ''}>
                        <button
                          type="button"
                          onClick={() => setMemberSearch('')}
                          class="text-steel-400 hover:bg-steel-100 hover:text-ink-900 absolute top-1/2 right-2 -translate-y-1/2 rounded-none p-1"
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
                  <ul class="divide-steel-200 border-steel-200 divide-y overflow-hidden rounded-sm border bg-white">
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
                              <span class="text-ink-900 truncate text-sm font-semibold">
                                {m.username}
                              </span>
                              <Show when={m.userId === collection.ownerId}>
                                <span class="tac-label rounded-none border border-olive-600 px-2 py-0.5 text-olive-600">
                                  Owner
                                </span>
                              </Show>
                              <Show
                                when={
                                  !m.canEdit && m.userId !== collection.ownerId
                                }
                              >
                                <span class="tac-label border-steel-300 text-steel-500 rounded-none border px-2 py-0.5">
                                  Read-only
                                </span>
                              </Show>
                            </div>
                          </div>
                          <Show
                            when={isOwner() && m.userId !== collection.ownerId}
                          >
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(m.userId)}
                              title="Remove member"
                              class="text-steel-400 hover:bg-steel-100 inline-flex h-7 w-7 items-center justify-center rounded-none hover:text-red-700"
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
                    <h2 class="tac-label border-steel-200 text-steel-500 mb-3 border-b pb-2">
                      Pending invitations ({collection.pendingInvites.length})
                    </h2>
                    <ul class="divide-steel-200 border-steel-200 divide-y overflow-hidden rounded-sm border bg-white">
                      <For each={collection.pendingInvites}>
                        {(p) => (
                          <li class="flex items-center justify-between gap-3 px-5 py-3">
                            <div class="flex items-center gap-3">
                              <Icon
                                path={envelope}
                                class="text-steel-400 h-4 w-4"
                              />
                              <div>
                                <div class="text-ink-900 text-sm font-semibold">
                                  {p.username}
                                </div>
                                <div class="text-steel-500 font-mono text-xs">
                                  waiting for them to accept
                                </div>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRemoveMember(p.userId)}
                              title="Cancel invitation"
                              class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-3 py-1.5 text-xs font-semibold"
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
                    <h2 class="tac-label border-steel-200 text-steel-500 mb-3 border-b pb-2">
                      Invite someone
                    </h2>
                    <form
                      onSubmit={handleInvite}
                      class="border-steel-200 rounded-sm border bg-white p-5"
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
                          class="border-steel-300 text-ink-900 focus:border-ink-900 w-full rounded-sm border bg-white px-4 py-2 text-sm focus:outline-none"
                        />
                        <button
                          type="submit"
                          disabled={inviting() || inviteValue().trim() === ''}
                          class="bg-ink-900 hover:bg-ink-800 inline-flex shrink-0 items-center gap-1.5 rounded-none px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          <Icon
                            path={plus}
                            class="h-3.5 w-3.5"
                          />
                          {inviting() ? 'Sending…' : 'Send invite'}
                        </button>
                      </div>
                      <p class="text-steel-500 mt-2 font-mono text-xs">
                        Only Pro accounts can be invited. They'll see the
                        invitation on their /collections page and have to accept
                        before they join.
                      </p>
                      <Show when={inviteError()}>
                        <p class="mt-2 text-sm text-red-700">{inviteError()}</p>
                      </Show>
                      <Show when={inviteSuccess()}>
                        <p class="mt-2 inline-flex items-center gap-1 text-sm text-olive-600">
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
 * Configs table, mirrors the look of /home so users feel at
 * home moving between their personal library and a collection.
 * =========================================================== */

function CollectionConfigsTable(props: {
  configs: CollectionConfig[]
  canDelete: boolean
  onDeleted: () => void
}) {
  return (
    <div class="border-steel-200 overflow-hidden rounded-sm border">
      {/* Column header */}
      <div class="tac-label border-steel-200 bg-steel-50 text-steel-500 hidden border-b px-6 py-3 sm:grid sm:grid-cols-12 sm:gap-4">
        <div class="sm:col-span-5 lg:col-span-4">Config</div>
        <div class="sm:col-span-2">Players</div>
        <div class="sm:col-span-1">Mods</div>
        <div class="hidden lg:col-span-2 lg:block">Platform</div>
        <div class="hidden lg:col-span-2 lg:block">Last edited</div>
        <div class="text-right sm:col-span-5 lg:col-span-1">Actions</div>
      </div>

      {/* Rows */}
      <ul class="divide-steel-200 divide-y bg-white">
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
      class="hover:bg-steel-50 grid cursor-pointer grid-cols-12 items-center gap-4 px-6 py-4"
      onClick={() => navigate(`/configs/${cfg().id}`)}
    >
      {/* Config name + scenario path */}
      <div class="col-span-12 flex items-center gap-3 sm:col-span-5 lg:col-span-4">
        <div class="border-steel-200 bg-steel-50 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border text-olive-600">
          <Icon
            path={serverStack}
            class="h-5 w-5"
          />
        </div>
        <div class="min-w-0">
          <div class="text-ink-900 truncate text-sm font-semibold">
            {cfg().name}
          </div>
          <div class="text-steel-500 truncate font-mono text-xs">
            <Show
              when={cfg().scenarioId}
              fallback={<span>Not set</span>}
            >
              {scenarioName()}
              {' · '}
              <span class="text-steel-400">{scenarioFullPath()}</span>
            </Show>
          </div>
        </div>
      </div>

      {/* Players */}
      <div class="col-span-4 sm:col-span-2">
        <div class="tac-label text-steel-500 sm:hidden">Players</div>
        <div class="text-ink-900 flex items-center gap-1.5 font-mono text-sm">
          <Icon
            path={userGroup}
            class="text-steel-400 h-4 w-4"
          />
          {cfg().maxPlayers}
        </div>
      </div>

      {/* Mods */}
      <div class="col-span-4 sm:col-span-1">
        <div class="tac-label text-steel-500 sm:hidden">Mods</div>
        <div class="text-ink-900 flex items-center gap-1.5 font-mono text-sm">
          <Icon
            path={puzzlePiece}
            class="text-steel-400 h-4 w-4"
          />
          {cfg().modCount}
        </div>
      </div>

      {/* Platform, hidden until lg to match /home */}
      <div class="hidden lg:col-span-2 lg:block">
        <span class="tac-label border-steel-300 text-steel-600 inline-flex items-center gap-1 rounded-none border px-2 py-0.5">
          <Icon
            path={globeAlt}
            class="text-steel-400 h-3 w-3"
          />
          {cfg().crossPlatform ? 'PC + Console' : 'PC'}
        </span>
      </div>

      {/* Last edited, relative time + username */}
      <div class="hidden lg:col-span-2 lg:block">
        <div class="text-steel-700 font-mono text-sm whitespace-nowrap">
          {relativeTime(cfg().updatedAt)}
        </div>
        <div class="text-steel-500 truncate font-mono text-xs">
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
      !window.confirm(`Delete "${props.config.name}"? This can't be undone.`)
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
      class="border-steel-300 text-steel-600 hover:bg-steel-100 inline-flex h-8 w-8 items-center justify-center rounded-none border bg-white transition-colors hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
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
      class={`inline-flex h-8 w-8 items-center justify-center rounded-none border transition-colors disabled:cursor-not-allowed ${
        copied()
          ? 'border-olive-600 bg-olive-100 text-olive-700'
          : 'border-steel-300 text-steel-600 hover:bg-steel-100 hover:text-ink-900 bg-white'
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
      alert(err instanceof Error ? err.message : 'Could not copy config.')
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
      class={`inline-flex h-8 w-8 items-center justify-center rounded-none border transition-colors disabled:cursor-not-allowed ${
        copied()
          ? 'border-olive-600 bg-olive-100 text-olive-700'
          : 'border-steel-300 text-steel-600 hover:bg-steel-100 hover:text-ink-900 bg-white'
      }`}
    >
      <Icon
        path={copied() ? check : documentDuplicate}
        class="h-4 w-4"
      />
    </button>
  )
}
