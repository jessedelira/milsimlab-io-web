import { useParams } from '@solidjs/router'
import { createSignal, For, Match, onSettled, Show, Switch } from 'solid-js'

import {
  getPublicGuide,
  type PublicGuideImage,
} from '../api/services/share.service'
import { Icon, serverStack, xMark } from '../components/icons'
import { createRequest } from '../utils/create-request'
import { renderGuideHtml } from '../utils/render-guide'

/**
 * Public, read-only operation-guide page reached via a share link
 * (/g/:token). No auth, no app nav. Renders the guide markdown + images.
 */
export function ShareGuidePage() {
  const params = useParams<{ token: string }>()
  const guide = createRequest(() => params.token, getPublicGuide)

  const [lightbox, setLightbox] = createSignal<PublicGuideImage | undefined>()

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') setLightbox(undefined)
  }
  onSettled(() => {
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  })

  return (
    <div class="bg-steel-50 text-ink-900 min-h-screen">
      <header class="border-ink-800 bg-ink-950 text-steel-100 border-b">
        <div class="mx-auto flex max-w-3xl items-center gap-2.5 px-4 py-4 sm:px-6">
          <span class="text-ink-950 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-olive-400">
            <Icon
              path={serverStack}
              class="h-4 w-4"
            />
          </span>
          <span class="text-base font-black tracking-tight text-white uppercase">
            MilSim Lab
          </span>
          <span class="tac-label text-steel-400 ml-auto">Operation guide</span>
        </div>
      </header>

      <main class="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-12">
        <Switch>
          <Match when={guide.loading()}>
            <p class="text-steel-500 font-mono text-sm">Loading guide…</p>
          </Match>

          <Match when={guide.error()}>
            <div class="border-steel-200 border bg-white p-10 text-center">
              <h1 class="font-display text-ink-900 text-xl font-bold tracking-tight uppercase">
                Guide not available
              </h1>
              <p class="text-steel-600 mx-auto mt-2 max-w-sm text-sm">
                This share link is no longer active, or it never existed. Ask
                whoever sent it for an updated link.
              </p>
            </div>
          </Match>

          <Match when={guide()}>
            {(g) => (
              <>
                <p class="tac-label text-steel-500">Briefing</p>
                <h1 class="font-display text-ink-900 mt-2 text-4xl font-black tracking-tight">
                  {g().name}
                </h1>

                <div
                  class="prose-guide border-steel-200 text-ink-800 mt-6 border bg-white p-5 text-base leading-relaxed sm:p-9"
                  innerHTML={renderGuideHtml(g().campaignGuide)}
                />

                <Show when={g().images.length > 0}>
                  <h2 class="tac-label border-steel-200 text-steel-500 mt-10 mb-3 border-b pb-2">
                    Images
                  </h2>
                  <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                    <For each={g().images}>
                      {(img) => (
                        <li class="group border-steel-200 bg-steel-50 relative overflow-hidden rounded-lg border">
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
                          <div class="text-ink-900 truncate px-3 py-2 text-xs font-medium">
                            {img.filename}
                          </div>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>

                <p class="border-steel-200 text-steel-500 mt-12 border-t pt-5 font-mono text-xs">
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
