import { useParams } from '@solidjs/router'
import {
  createResource,
  createSignal,
  For,
  Match,
  onCleanup,
  Show,
  Switch,
} from 'solid-js'
import { Icon } from 'solid-heroicons'
import { serverStack, xMark } from 'solid-heroicons/outline'

import {
  getPublicGuide,
  type PublicGuideImage,
} from '../api/services/share.service'
import { renderGuideHtml } from '../utils/render-guide'

/**
 * Public, read-only operation-guide page reached via a share link
 * (/g/:token). No auth, no app nav. Renders the guide markdown + images.
 */
export function ShareGuidePage() {
  const params = useParams<{ token: string }>()
  const [guide] = createResource(() => params.token, getPublicGuide)

  const [lightbox, setLightbox] = createSignal<PublicGuideImage | undefined>()

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') setLightbox(undefined)
  }
  document.addEventListener('keydown', onKeyDown)
  onCleanup(() => document.removeEventListener('keydown', onKeyDown))

  return (
    <div class="min-h-screen bg-steel-50 text-ink-900">
      <header class="border-b border-ink-800 bg-ink-950 text-steel-100">
        <div class="mx-auto flex max-w-3xl items-center gap-2.5 px-6 py-4">
          <span class="flex h-7 w-7 items-center justify-center border border-brass-500 text-brass-400">
            <Icon
              path={serverStack}
              class="h-4 w-4"
            />
          </span>
          <span class="text-base font-black tracking-tight text-white uppercase">
            MilSim Lab
          </span>
          <span class="tac-label ml-auto text-steel-400">Operation guide</span>
        </div>
      </header>

      <main class="mx-auto max-w-3xl px-6 py-12">
        <Switch>
          <Match when={guide.loading}>
            <p class="font-mono text-sm text-steel-500">Loading guide…</p>
          </Match>

          <Match when={guide.error}>
            <div class="border border-steel-200 bg-white p-10 text-center">
              <h1 class="font-display text-xl font-bold tracking-tight text-ink-900 uppercase">
                Guide not available
              </h1>
              <p class="mx-auto mt-2 max-w-sm text-sm text-steel-600">
                This share link is no longer active, or it never existed. Ask
                whoever sent it for an updated link.
              </p>
            </div>
          </Match>

          <Match when={guide()}>
            {(g) => (
              <>
                <p class="tac-label text-steel-500">Briefing</p>
                <h1 class="mt-2 font-display text-4xl font-black tracking-tight text-ink-900 uppercase">
                  {g().name}
                </h1>

                <div
                  class="prose-guide mt-8 border border-steel-200 bg-white px-6 py-6 text-sm leading-relaxed text-ink-800"
                  innerHTML={renderGuideHtml(g().campaignGuide)}
                />

                <Show when={g().images.length > 0}>
                  <h2 class="tac-label mt-10 mb-3 border-b border-steel-200 pb-2 text-steel-500">
                    Images
                  </h2>
                  <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    <For each={g().images}>
                      {(img) => (
                        <li class="group relative overflow-hidden rounded-none border border-steel-200 bg-steel-50">
                          <button
                            type="button"
                            onClick={() => setLightbox(img)}
                            class="block aspect-video w-full overflow-hidden"
                          >
                            <img
                              src={img.viewUrl}
                              alt={img.filename}
                              loading="lazy"
                              class="h-full w-full object-cover transition-transform group-hover:scale-105"
                            />
                          </button>
                          <div class="truncate px-3 py-2 text-xs font-medium text-ink-900">
                            {img.filename}
                          </div>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>

                <p class="mt-12 border-t border-steel-200 pt-5 font-mono text-xs text-steel-500">
                  Shared via MilSim Lab.
                </p>
              </>
            )}
          </Match>
        </Switch>
      </main>

      {/* Lightbox */}
      <Show when={lightbox()}>
        {(img) => (
          <div
            onClick={() => setLightbox(undefined)}
            class="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6"
          >
            <button
              type="button"
              onClick={() => setLightbox(undefined)}
              title="Close"
              aria-label="Close"
              class="absolute top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-none bg-white/10 text-white hover:bg-white/20"
            >
              <Icon
                path={xMark}
                class="h-5 w-5"
              />
            </button>
            <img
              src={img().viewUrl}
              alt={img().filename}
              onClick={(e) => e.stopPropagation()}
              class="max-h-[90vh] max-w-[90vw] rounded-none object-contain shadow-2xl"
            />
          </div>
        )}
      </Show>
    </div>
  )
}
