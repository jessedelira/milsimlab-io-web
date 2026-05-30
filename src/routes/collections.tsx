import { A, useNavigate } from '@solidjs/router'
import {
  createResource,
  createSignal,
  For,
  Show,
} from 'solid-js'
import { Icon } from 'solid-heroicons'
import {
  arrowPath,
  check,
  envelope,
  plus,
  userGroup,
  xMark,
} from 'solid-heroicons/outline'

import {
  acceptInvitation,
  createCollection,
  declineInvitation,
  listCollections,
  listInvitations,
} from '../api/services/collections.service'
import { useAuth } from '../contexts/auth-context'
import { hasFullAccess } from '../utils/access'

export function CollectionsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [collections, { refetch: refetchCollections }] =
    createResource(listCollections)
  const [invitations, { refetch: refetchInvites }] =
    createResource(listInvitations)
  const [creating, setCreating] = createSignal(false)
  const [newName, setNewName] = createSignal('')
  const [newDescription, setNewDescription] = createSignal('')
  const [creatingError, setCreatingError] = createSignal<string | undefined>()
  const [submitting, setSubmitting] = createSignal(false)

  const isPaid = () => hasFullAccess(user())

  async function handleCreate(e: SubmitEvent) {
    e.preventDefault()
    if (submitting() || newName().trim() === '') return
    setSubmitting(true)
    setCreatingError(undefined)
    try {
      const created = await createCollection({
        name: newName().trim(),
        description: newDescription().trim(),
      })
      setNewName('')
      setNewDescription('')
      setCreating(false)
      navigate(`/collections/${created.id}`)
    } catch (err) {
      setCreatingError(
        err instanceof Error ? err.message : 'Could not create collection.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  async function handleAccept(collectionId: string) {
    try {
      await acceptInvitation(collectionId)
      await Promise.all([refetchInvites(), refetchCollections()])
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not accept.')
    }
  }

  async function handleDecline(collectionId: string) {
    try {
      await declineInvitation(collectionId)
      await refetchInvites()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not decline.')
    }
  }

  return (
    <div class="min-h-screen bg-steel-50">
      <main class="mx-auto max-w-5xl px-6 py-12">
        <div class="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="tac-label text-steel-500">Collections</p>
            <h1 class="mt-2 text-4xl font-extrabold tracking-tight text-ink-900 uppercase">
              Your shared libraries
            </h1>
            <p class="mt-2 text-base text-steel-600">
              Group configs and share them with other Pro accounts.
            </p>
          </div>
          <button
            type="button"
            disabled={!isPaid()}
            onClick={() => setCreating(true)}
            title={isPaid() ? 'Create a new collection' : 'Upgrade to Pro to create collections'}
            class="inline-flex items-center justify-center gap-2 rounded-none bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:bg-steel-300"
          >
            <Icon
              path={plus}
              class="h-4 w-4"
            />
            New collection
          </button>
        </div>

        {/* Pending invitations */}
        <Show
          when={
            !invitations.loading &&
            (invitations()?.length ?? 0) > 0
          }
        >
          <section class="mt-10">
            <h2 class="tac-label mb-3 text-steel-500">
              Pending invitations
            </h2>
            <ul class="space-y-3">
              <For each={invitations() ?? []}>
                {(inv) => (
                  <li class="flex flex-col gap-3 rounded-sm border border-steel-200 bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex items-start gap-3">
                      <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-sm border border-steel-200 bg-steel-50 text-olive-600">
                        <Icon
                          path={envelope}
                          class="h-5 w-5"
                        />
                      </div>
                      <div>
                        <p class="text-sm font-semibold text-ink-900">
                          {inv.name}
                        </p>
                        <p class="font-mono text-xs text-steel-500">
                          Invited by{' '}
                          <span class="text-steel-700">{inv.invitedByUsername}</span>
                        </p>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDecline(inv.collectionId)}
                        class="rounded-none border border-steel-300 bg-white px-3 py-1.5 text-xs font-semibold text-steel-700 hover:bg-steel-100"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAccept(inv.collectionId)}
                        title="Accept invitation"
                        class="inline-flex items-center gap-1.5 rounded-none bg-olive-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-olive-700 disabled:cursor-not-allowed disabled:bg-steel-300"
                      >
                        <Icon
                          path={check}
                          class="h-3.5 w-3.5"
                        />
                        Accept
                      </button>
                    </div>
                  </li>
                )}
              </For>
            </ul>
          </section>
        </Show>

        {/* Create form */}
        <Show when={creating()}>
          <form
            onSubmit={handleCreate}
            class="mt-8 space-y-3 rounded-sm border border-steel-200 bg-white p-6"
          >
            <h3 class="text-lg font-bold tracking-tight text-ink-900">New collection</h3>
            <input
              type="text"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
              placeholder="Collection name"
              required
              class="w-full rounded-sm border border-steel-300 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-ink-900 focus:outline-none"
              autofocus
            />
            <textarea
              value={newDescription()}
              onInput={(e) => setNewDescription(e.currentTarget.value)}
              placeholder="Optional description"
              rows={2}
              class="w-full resize-y rounded-sm border border-steel-300 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-ink-900 focus:outline-none"
            />
            <Show when={creatingError()}>
              <p class="text-sm text-red-700">{creatingError()}</p>
            </Show>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false)
                  setCreatingError(undefined)
                }}
                class="rounded-none border border-steel-300 bg-white px-4 py-2 text-sm font-semibold text-steel-700 hover:bg-steel-100"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting() || newName().trim() === ''}
                class="rounded-none bg-ink-900 px-5 py-2 text-sm font-semibold text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting() ? 'Creating…' : 'Create'}
              </button>
            </div>
          </form>
        </Show>

        {/* Collections list */}
        <section class="mt-10">
          <Show
            when={!collections.loading}
            fallback={
              <div class="space-y-2">
                <For each={[0, 1, 2]}>
                  {() => (
                    <div class="h-20 rounded-sm border border-steel-200 bg-steel-100" />
                  )}
                </For>
              </div>
            }
          >
            <Show
              when={!collections.error}
              fallback={
                <div class="rounded-sm border border-steel-200 bg-white p-6 text-center text-sm text-steel-600">
                  Couldn't load collections.{' '}
                  <button
                    type="button"
                    onClick={() => void refetchCollections()}
                    class="font-semibold text-olive-600 underline hover:text-olive-700"
                  >
                    Retry
                  </button>
                </div>
              }
            >
              <Show
                when={(collections() ?? []).length > 0}
                fallback={<EmptyState canCreate={isPaid()} />}
              >
                <ul class="space-y-3">
                  <For each={collections() ?? []}>
                    {(c) => (
                      <li>
                        <A
                          href={`/collections/${c.id}`}
                          class="flex items-center justify-between gap-4 rounded-sm border border-steel-200 bg-white p-5 hover:border-ink-900"
                        >
                          <div class="min-w-0">
                            <div class="flex items-center gap-2">
                              <h3 class="truncate text-base font-bold tracking-tight text-ink-900">
                                {c.name}
                              </h3>
                              <Show when={c.role === 'owner'}>
                                <span class="tac-label rounded-none border border-olive-600 px-2 py-0.5 text-olive-600">
                                  Owner
                                </span>
                              </Show>
                            </div>
                            <Show when={c.description}>
                              <p class="mt-1 truncate text-sm text-steel-600">
                                {c.description}
                              </p>
                            </Show>
                          </div>
                          <div class="flex shrink-0 items-center gap-4 font-mono text-xs text-steel-500">
                            <span class="inline-flex items-center gap-1">
                              <Icon
                                path={userGroup}
                                class="h-3.5 w-3.5 text-steel-400"
                              />
                              {c.memberCount + 1}
                            </span>
                            <span>{c.configCount} configs</span>
                          </div>
                        </A>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </Show>
          </Show>
        </section>
      </main>
    </div>
  )
}

function EmptyState(props: { canCreate: boolean }) {
  return (
    <div class="rounded-sm border border-dashed border-steel-300 bg-white p-12 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-sm border border-steel-200 bg-steel-50 text-steel-400">
        <Icon
          path={userGroup}
          class="h-6 w-6"
        />
      </div>
      <h2 class="mt-5 text-lg font-bold tracking-tight text-ink-900">
        No collections yet
      </h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-steel-600">
        Collections let you group configs and share them with other Pro
        accounts you invite. The whole group co-edits.
      </p>
      <Show
        when={props.canCreate}
        fallback={
          <A
            href="/checkout?tier=pro"
            class="mt-6 inline-flex items-center gap-2 rounded-none bg-ink-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-ink-800"
          >
            Upgrade to Pro
          </A>
        }
      >
        <p class="mt-5 font-mono text-xs text-steel-500">
          Use the "New collection" button above to create your first one.
        </p>
      </Show>
    </div>
  )
}

// Re-export icons used inline (some are imported but only used in JSX above).
export { arrowPath, xMark }
