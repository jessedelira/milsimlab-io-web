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

  const isPaid = () => user()?.subscriptionTier === 'pro'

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
    <div class="min-h-screen bg-white">
      <main class="mx-auto max-w-5xl px-6 py-12">
        <div class="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="text-sm font-medium text-gray-500">Collections</p>
            <h1 class="mt-1 text-4xl font-semibold tracking-tight text-gray-900">
              Your shared libraries
            </h1>
            <p class="mt-2 text-base text-gray-600">
              Group configs and share them with other Pro accounts.
            </p>
          </div>
          <button
            type="button"
            disabled={!isPaid()}
            onClick={() => setCreating(true)}
            title={isPaid() ? 'Create a new collection' : 'Upgrade to Pro to create collections'}
            class="inline-flex items-center justify-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-gray-800 disabled:cursor-not-allowed disabled:bg-gray-400"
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
            <h2 class="mb-3 text-sm font-semibold tracking-wide text-gray-500 uppercase">
              Pending invitations
            </h2>
            <ul class="space-y-3">
              <For each={invitations() ?? []}>
                {(inv) => (
                  <li class="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div class="flex items-start gap-3">
                      <div class="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <Icon
                          path={envelope}
                          class="h-5 w-5"
                        />
                      </div>
                      <div>
                        <p class="text-sm font-semibold text-amber-900">
                          {inv.name}
                        </p>
                        <p class="text-xs text-amber-800">
                          Invited by{' '}
                          <span class="font-medium">{inv.invitedByUsername}</span>
                        </p>
                      </div>
                    </div>
                    <div class="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleDecline(inv.collectionId)}
                        class="rounded-full border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100"
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleAccept(inv.collectionId)}
                        title="Accept invitation"
                        class="inline-flex items-center gap-1.5 rounded-full bg-amber-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-800 disabled:cursor-not-allowed disabled:bg-amber-300"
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
            class="mt-8 space-y-3 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm"
          >
            <h3 class="text-lg font-semibold text-gray-900">New collection</h3>
            <input
              type="text"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
              placeholder="Collection name"
              required
              class="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
              autofocus
            />
            <textarea
              value={newDescription()}
              onInput={(e) => setNewDescription(e.currentTarget.value)}
              placeholder="Optional description"
              rows={2}
              class="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm text-gray-900 focus:border-gray-900 focus:outline-none"
            />
            <Show when={creatingError()}>
              <p class="text-sm text-red-600">⚠ {creatingError()}</p>
            </Show>
            <div class="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setCreating(false)
                  setCreatingError(undefined)
                }}
                class="rounded-full border border-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting() || newName().trim() === ''}
                class="rounded-full bg-gray-900 px-5 py-2 text-sm font-medium text-white shadow-sm hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-50"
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
                    <div class="h-20 animate-pulse rounded-2xl border border-gray-100 bg-gray-50" />
                  )}
                </For>
              </div>
            }
          >
            <Show
              when={!collections.error}
              fallback={
                <div class="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700">
                  Couldn't load collections.{' '}
                  <button
                    type="button"
                    onClick={() => void refetchCollections()}
                    class="font-medium underline"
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
                          class="flex items-center justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 hover:border-gray-300 hover:shadow-sm"
                        >
                          <div class="min-w-0">
                            <div class="flex items-center gap-2">
                              <h3 class="truncate text-base font-semibold text-gray-900">
                                {c.name}
                              </h3>
                              <Show when={c.role === 'owner'}>
                                <span class="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase">
                                  Owner
                                </span>
                              </Show>
                            </div>
                            <Show when={c.description}>
                              <p class="mt-1 truncate text-sm text-gray-600">
                                {c.description}
                              </p>
                            </Show>
                          </div>
                          <div class="flex shrink-0 items-center gap-4 text-xs text-gray-500">
                            <span class="inline-flex items-center gap-1">
                              <Icon
                                path={userGroup}
                                class="h-3.5 w-3.5 text-gray-400"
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
    <div class="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-gray-400 shadow-sm">
        <Icon
          path={userGroup}
          class="h-6 w-6"
        />
      </div>
      <h2 class="mt-5 text-lg font-semibold text-gray-900">
        No collections yet
      </h2>
      <p class="mx-auto mt-2 max-w-md text-sm text-gray-600">
        Collections let you group configs and share them with other Pro
        accounts you invite. The whole group co-edits.
      </p>
      <Show
        when={props.canCreate}
        fallback={
          <A
            href="/checkout?tier=pro"
            class="mt-6 inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
          >
            Upgrade to Pro
          </A>
        }
      >
        <p class="mt-5 text-xs text-gray-500">
          Use the "New collection" button above to create your first one.
        </p>
      </Show>
    </div>
  )
}

// Re-export icons used inline (some are imported but only used in JSX above).
export { arrowPath, xMark }
