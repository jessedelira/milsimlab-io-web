import { useNavigate } from '@solidjs/router'
import {
  createMemo,
  createSignal,
  Errored,
  For,
  Loading,
  refresh,
  Show,
} from 'solid-js'

import {
  acceptInvitation,
  createCollection,
  declineInvitation,
  listCollections,
  listInvitations,
} from '../api/services/collections.service'
import {
  Icon,
  arrowPath,
  check,
  envelope,
  plus,
  userGroup,
  xMark,
} from '../components/icon'
import { useAuth } from '../contexts/auth-context'
import { hasFullAccess } from '../utils/access'

export function CollectionsPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const collections = createMemo(() => listCollections())
  // Invitations are a non-blocking extra: a failure just hides the section.
  const invitations = createMemo(async () => {
    try {
      return await listInvitations()
    } catch {
      return []
    }
  })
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
      await Promise.all([refresh(invitations), refresh(collections)])
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not accept.')
    }
  }

  async function handleDecline(collectionId: string) {
    try {
      await declineInvitation(collectionId)
      await refresh(invitations)
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not decline.')
    }
  }

  return (
    <div class="bg-steel-50 min-h-screen">
      <main class="mx-auto max-w-5xl px-6 py-12">
        <div class="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p class="tac-label text-steel-500">Collections</p>
            <h1 class="text-ink-900 mt-2 text-4xl font-extrabold tracking-tight uppercase">
              Your shared libraries
            </h1>
            <p class="text-steel-600 mt-2 text-base">
              Group configs and share them with other Pro accounts.
            </p>
          </div>
          <button
            type="button"
            disabled={!isPaid()}
            onClick={() => setCreating(true)}
            title={
              isPaid()
                ? 'Create a new collection'
                : 'Upgrade to Pro to create collections'
            }
            class="bg-ink-900 hover:bg-ink-800 disabled:bg-steel-300 inline-flex items-center justify-center gap-2 rounded-none px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed"
          >
            <Icon
              path={plus}
              class="h-4 w-4"
            />
            New collection
          </button>
        </div>

        {/* Pending invitations */}
        <Loading fallback={null}>
          <Show when={invitations().length > 0}>
            <section class="mt-10">
              <h2 class="tac-label text-steel-500 mb-3">Pending invitations</h2>
              <ul class="space-y-3">
                <For each={invitations()}>
                  {(inv) => (
                    <li class="border-steel-200 flex flex-col gap-3 rounded-sm border bg-white px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                      <div class="flex items-start gap-3">
                        <div class="bg-steel-50 flex h-9 w-9 shrink-0 items-center justify-center rounded-sm text-olive-600">
                          <Icon
                            path={envelope}
                            class="h-5 w-5"
                          />
                        </div>
                        <div>
                          <p class="text-ink-900 text-sm font-semibold">
                            {inv.name}
                          </p>
                          <p class="text-steel-500 font-mono text-xs">
                            Invited by{' '}
                            <span class="text-steel-700">
                              {inv.invitedByUsername}
                            </span>
                          </p>
                        </div>
                      </div>
                      <div class="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleDecline(inv.collectionId)}
                          class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-3 py-1.5 text-xs font-semibold"
                        >
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAccept(inv.collectionId)}
                          title="Accept invitation"
                          class="disabled:bg-steel-300 inline-flex items-center gap-1.5 rounded-none bg-olive-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-olive-700 disabled:cursor-not-allowed"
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
        </Loading>

        {/* Create form */}
        <Show when={creating()}>
          <form
            onSubmit={handleCreate}
            class="border-steel-200 mt-8 space-y-3 rounded-sm border bg-white p-6"
          >
            <h3 class="text-ink-900 text-lg font-bold tracking-tight">
              New collection
            </h3>
            <input
              type="text"
              value={newName()}
              onInput={(e) => setNewName(e.currentTarget.value)}
              placeholder="Collection name"
              required
              class="border-steel-300 text-ink-900 focus:border-ink-900 w-full rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
              autofocus
            />
            <textarea
              value={newDescription()}
              onInput={(e) => setNewDescription(e.currentTarget.value)}
              placeholder="Optional description"
              rows={2}
              class="border-steel-300 text-ink-900 focus:border-ink-900 w-full resize-y rounded-sm border bg-white px-4 py-2.5 text-sm focus:outline-none"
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
                class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-4 py-2 text-sm font-semibold"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting() || newName().trim() === ''}
                class="bg-ink-900 hover:bg-ink-800 rounded-none px-5 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting() ? 'Creating…' : 'Create'}
              </button>
            </div>
          </form>
        </Show>

        {/* Collections list */}
        <section class="mt-10">
          <Errored
            fallback={(err, reset) => {
              const error = err()
              return (
                <div class="border-steel-200 text-steel-600 rounded-sm border bg-white p-6 text-center text-sm">
                  Couldn't load collections.{' '}
                  <button
                    type="button"
                    onClick={reset}
                    title={
                      error instanceof Error ? error.message : String(error)
                    }
                    class="font-semibold text-olive-600 underline hover:text-olive-700"
                  >
                    Retry
                  </button>
                </div>
              )
            }}
          >
            <Loading
              fallback={
                <div class="space-y-2">
                  <For each={[0, 1, 2]}>
                    {() => (
                      <div class="border-steel-200 bg-steel-100 h-20 rounded-sm border" />
                    )}
                  </For>
                </div>
              }
            >
              <Show
                when={collections().length > 0}
                fallback={<EmptyState canCreate={isPaid()} />}
              >
                <ul class="space-y-3">
                  <For each={collections()}>
                    {(c) => (
                      <li>
                        <a
                          href={`/collections/${c.id}`}
                          class="border-steel-200 hover:border-ink-900 flex items-center justify-between gap-4 rounded-sm border bg-white p-5"
                        >
                          <div class="min-w-0">
                            <div class="flex items-center gap-2">
                              <h3 class="text-ink-900 truncate text-base font-bold tracking-tight">
                                {c.name}
                              </h3>
                              <Show when={c.role === 'owner'}>
                                <span class="tac-label rounded-none border border-olive-600 px-2 py-0.5 text-olive-600">
                                  Owner
                                </span>
                              </Show>
                            </div>
                            <Show when={c.description}>
                              <p class="text-steel-600 mt-1 truncate text-sm">
                                {c.description}
                              </p>
                            </Show>
                          </div>
                          <div class="text-steel-500 flex shrink-0 items-center gap-4 font-mono text-xs">
                            <span class="inline-flex items-center gap-1">
                              <Icon
                                path={userGroup}
                                class="text-steel-400 h-3.5 w-3.5"
                              />
                              {c.memberCount + 1}
                            </span>
                            <span>{c.configCount} configs</span>
                          </div>
                        </a>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            </Loading>
          </Errored>
        </section>
      </main>
    </div>
  )
}

function EmptyState(props: { canCreate: boolean }) {
  return (
    <div class="border-steel-300 rounded-sm border border-dashed bg-white p-12 text-center">
      <div class="bg-steel-50 text-steel-400 mx-auto flex h-12 w-12 items-center justify-center rounded-sm">
        <Icon
          path={userGroup}
          class="h-6 w-6"
        />
      </div>
      <h2 class="text-ink-900 mt-5 text-lg font-bold tracking-tight">
        No collections yet
      </h2>
      <p class="text-steel-600 mx-auto mt-2 max-w-md text-sm">
        Collections let you group configs and share them with other Pro accounts
        you invite. The whole group co-edits.
      </p>
      <Show
        when={props.canCreate}
        fallback={
          <a
            href="/checkout?tier=pro"
            class="bg-ink-900 hover:bg-ink-800 mt-6 inline-flex items-center gap-2 rounded-none px-5 py-2.5 text-sm font-semibold text-white"
          >
            Upgrade to Pro
          </a>
        }
      >
        <p class="text-steel-500 mt-5 font-mono text-xs">
          Use the "New collection" button above to create your first one.
        </p>
      </Show>
    </div>
  )
}

// Re-export icons used inline (some are imported but only used in JSX above).
export { arrowPath, xMark }
