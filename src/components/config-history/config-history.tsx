import { Icon } from 'solid-heroicons'
import { clock, xMark } from 'solid-heroicons/outline'
import { createResource, For, Show } from 'solid-js'

import { listRevisions, relativeTime } from '../../api/services/configs.service'

interface ConfigHistoryModalProps {
  configId: string
  configName: string
  onClose: () => void
}

/**
 * Read-only, git-log-style change history for a config. Entries are
 * written server-side on every meaningful save (rename, mods added or
 * removed, scenario change, …); no-op saves don't appear.
 */
export function ConfigHistoryModal(props: ConfigHistoryModalProps) {
  const [revisions] = createResource(() => listRevisions(props.configId))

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
              Revision history
            </h2>
            <p class="text-steel-600 mt-1 truncate text-sm">
              {props.configName}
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
          <Show
            when={!revisions.loading}
            fallback={<p class="text-steel-500 text-sm">Loading history…</p>}
          >
            <Show
              when={!revisions.error}
              fallback={
                <p class="text-sm text-red-700">
                  Couldn't load the history. Close this and try again.
                </p>
              }
            >
              <Show
                when={(revisions() ?? []).length > 0}
                fallback={
                  <p class="text-steel-600 text-sm">
                    No history yet. Changes will show up here after the next
                    save.
                  </p>
                }
              >
                <ol class="border-steel-200 relative ml-2 space-y-5 border-l pl-5">
                  <For each={revisions()}>
                    {(rev) => (
                      <li class="relative">
                        <span class="border-steel-300 absolute top-1 -left-[27px] flex h-4 w-4 items-center justify-center rounded-none border bg-white">
                          <Icon
                            path={clock}
                            class="text-steel-500 h-3 w-3"
                          />
                        </span>
                        <p class="text-steel-500 text-xs">
                          <span
                            title={new Date(rev.createdAt).toLocaleString()}
                          >
                            {relativeTime(rev.createdAt)}
                          </span>
                          <Show when={rev.editorUsername}>
                            {' '}
                            · {rev.editorUsername}
                          </Show>
                        </p>
                        <ul class="mt-1 space-y-0.5">
                          <For each={rev.changes}>
                            {(line) => (
                              <li class="text-ink-900 text-sm">{line}</li>
                            )}
                          </For>
                        </ul>
                      </li>
                    )}
                  </For>
                </ol>
              </Show>
            </Show>
          </Show>
        </div>
      </div>
    </div>
  )
}
