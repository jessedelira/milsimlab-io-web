import { A, useNavigate, useParams } from '@solidjs/router'
import {
  createEffect,
  createResource,
  createSignal,
  Show,
} from 'solid-js'
import { Icon } from 'solid-heroicons'
import { arrowLeft, check, chevronRight, lockClosed } from 'solid-heroicons/outline'

import { getConfig, updateConfig } from '../api/services/configs.service'
import { CampaignGuideEditor } from '../components/campaign-guide/campaign-guide-editor'
import { ConfigImageGallery } from '../components/image-gallery/config-image-gallery'
import { useAuth } from '../contexts/auth-context'

export function OperationGuidePage() {
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuth()
  const [resource] = createResource(() => params.id, getConfig)

  const [guide, setGuide] = createSignal('')
  const [dirty, setDirty] = createSignal(false)
  const [saving, setSaving] = createSignal(false)
  const [saveError, setSaveError] = createSignal<string | undefined>()
  const [savedNotice, setSavedNotice] = createSignal(false)

  // Seed the editor once the config has loaded.
  createEffect(() => {
    const loaded = resource()
    if (loaded && !dirty()) {
      setGuide(loaded.campaignGuide ?? '')
    }
  })

  const canEdit = () => user()?.subscriptionTier === 'pro'

  async function handleSave() {
    const loaded = resource()
    if (!loaded || saving()) return
    setSaving(true)
    setSaveError(undefined)
    try {
      await updateConfig(loaded.id, {
        name: loaded.name,
        description: loaded.description,
        status: loaded.status,
        serverConfig: loaded.config,
        campaignGuide: guide(),
      })
      setDirty(false)
      setSavedNotice(true)
      setTimeout(() => setSavedNotice(false), 2500)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div class="min-h-screen bg-steel-50">
      <Show
        when={!resource.loading && resource()}
        fallback={
          <div class="mx-auto max-w-md px-6 py-24 text-center text-sm text-steel-500">
            Loading…
          </div>
        }
      >
        {(c) => {
          const cfg = c()
          return (
            <>
              {/* Header — visually identical to the /configs/:id header so
                  switching tabs feels like a body swap, not a page change. */}
              <header class="sticky top-0 z-20 border-b border-steel-200 bg-white">
                <div class="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-6 py-4">
                  <div class="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => navigate('/home')}
                      title="Back to home"
                      class="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-none border border-steel-300 text-steel-700 hover:bg-steel-100"
                    >
                      <Icon
                        path={arrowLeft}
                        class="h-4 w-4"
                      />
                    </button>
                    <div class="flex min-w-0 items-center gap-1 text-sm text-steel-500">
                      <A
                        href="/home"
                        class="hover:text-ink-900"
                      >
                        Configs
                      </A>
                      <Icon
                        path={chevronRight}
                        class="h-3.5 w-3.5"
                      />
                      <span class="truncate font-medium text-ink-900">
                        {cfg.name}
                      </span>
                    </div>
                  </div>

                  <div class="flex items-center gap-2">
                    {/* Tab toggle — same one rendered on /configs/:id */}
                    <div class="hidden items-center gap-1 rounded-none border border-steel-300 bg-white p-0.5 sm:flex">
                      <A
                        href={`/configs/${cfg.id}`}
                        class="rounded-none px-3 py-1 text-xs font-medium text-steel-700 hover:bg-steel-100"
                      >
                        Config
                      </A>
                      <span class="rounded-none bg-ink-900 px-3 py-1 text-xs font-medium text-white">
                        Operation guide
                      </span>
                    </div>

                    <Show when={savedNotice()}>
                      <span class="tac-label inline-flex items-center gap-1 border border-olive-600 px-2.5 py-1 text-olive-700">
                        <Icon
                          path={check}
                          class="h-3.5 w-3.5"
                        />
                        Saved
                      </span>
                    </Show>
                    <Show when={saveError()}>
                      <span
                        title={saveError()}
                        class="inline-flex items-center rounded-none border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
                      >
                        {saveError()}
                      </span>
                    </Show>

                    <button
                      type="button"
                      onClick={() => void handleSave()}
                      disabled={!canEdit() || !dirty() || saving()}
                      class="rounded-none bg-ink-900 px-4 py-2 text-sm font-medium text-white hover:bg-ink-800 disabled:cursor-not-allowed disabled:bg-steel-400"
                    >
                      {saving() ? 'Saving…' : 'Save'}
                    </button>
                  </div>
                </div>
              </header>

              {/* Body — narrower than the header on purpose: editor + JSON
                  pane needs the 1400px on /configs/:id, but the guide is
                  long-form text so it reads better at a column width. */}
              <main class="mx-auto max-w-5xl px-6 py-8 space-y-12">
                <Show
                  when={canEdit()}
                  fallback={<UpgradeOverlay />}
                >
                  <section class="space-y-3">
                    <div class="flex items-baseline justify-between gap-3">
                      <h2 class="text-base font-bold tracking-tight text-ink-900 uppercase">
                        Briefing
                      </h2>
                      <span class="font-mono text-xs text-steel-500">
                        Markdown · use the toolbar for headings, lists, and
                        links
                      </span>
                    </div>
                    <CampaignGuideEditor
                      value={guide()}
                      onChange={(v) => {
                        setGuide(v)
                        setDirty(true)
                      }}
                      canEdit={canEdit()}
                    />
                  </section>

                  <ConfigImageGallery
                    configId={cfg.id}
                    canEdit={canEdit()}
                  />
                </Show>
              </main>
            </>
          )
        }}
      </Show>
    </div>
  )
}

function UpgradeOverlay() {
  return (
    <div class="rounded-none border border-dashed border-steel-300 bg-steel-50 p-12 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-none bg-ink-900 text-olive-300">
        <Icon
          path={lockClosed}
          class="h-6 w-6"
        />
      </div>
      <p class="tac-label mt-4 inline-flex items-center gap-1.5 border border-olive-600 px-2.5 py-1 text-olive-700">
        Pro feature
      </p>
      <h3 class="mt-3 text-2xl font-extrabold tracking-tight text-ink-900">
        The Operation Guide is part of Pro.
      </h3>
      <p class="mx-auto mt-2 max-w-md text-sm text-steel-600">
        Write briefings, attach maps and ORBAT graphics, keep it all next to
        the config that loads them.
      </p>
      <A
        href="/checkout?tier=pro"
        class="mt-6 inline-flex items-center gap-2 rounded-none bg-ink-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-ink-800"
      >
        Upgrade to Pro
      </A>
    </div>
  )
}
