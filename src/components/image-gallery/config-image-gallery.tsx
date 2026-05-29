import {
  createResource,
  createSignal,
  For,
  onCleanup,
  Show,
} from 'solid-js'
import { Icon } from 'solid-heroicons'
import { arrowUpTray, photo, xMark } from 'solid-heroicons/outline'

import {
  deleteAsset,
  listAssets,
  uploadImage,
  type ConfigAsset,
} from '../../api/services/assets.service'

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp']
const MAX_BYTES = 5 * 1024 * 1024 // 5MB — server caps here too

export function ConfigImageGallery(props: {
  configId: string
  canEdit: boolean
}) {
  const [assets, { refetch }] = createResource(
    () => props.configId,
    listAssets,
  )
  const [uploading, setUploading] = createSignal(false)
  const [uploadError, setUploadError] = createSignal<string | undefined>()
  const [lightbox, setLightbox] = createSignal<ConfigAsset | undefined>()
  const [dragOver, setDragOver] = createSignal(false)

  async function handleFiles(files: FileList | File[]) {
    if (!props.canEdit) return
    setUploadError(undefined)
    const list = Array.from(files)
    if (list.length === 0) return
    setUploading(true)
    try {
      for (const file of list) {
        if (!ACCEPTED_TYPES.includes(file.type)) {
          throw new Error(
            `"${file.name}" isn't a supported image (PNG, JPG, or WebP only).`,
          )
        }
        if (file.size > MAX_BYTES) {
          throw new Error(
            `"${file.name}" is over the 5 MB limit (${formatSize(file.size)}).`,
          )
        }
      }
      // Upload sequentially so error messages are easier to attribute.
      for (const file of list) {
        await uploadImage(props.configId, file)
      }
      await refetch()
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Upload failed.',
      )
    } finally {
      setUploading(false)
    }
  }

  function onInputChange(e: Event & { currentTarget: HTMLInputElement }) {
    const files = e.currentTarget.files
    if (files) void handleFiles(files)
    e.currentTarget.value = '' // allow re-selecting the same file
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setDragOver(false)
    if (!props.canEdit) return
    const files = e.dataTransfer?.files
    if (files) void handleFiles(files)
  }

  async function handleDelete(asset: ConfigAsset) {
    if (!props.canEdit) return
    if (!confirm(`Remove "${asset.filename}"?`)) return
    try {
      await deleteAsset(props.configId, asset.id)
      await refetch()
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Could not delete.')
    }
  }

  // Close lightbox on Escape.
  function onKeyDown(e: KeyboardEvent) {
    if (e.key === 'Escape') setLightbox(undefined)
  }
  document.addEventListener('keydown', onKeyDown)
  onCleanup(() => document.removeEventListener('keydown', onKeyDown))

  return (
    <section class="space-y-4">
      <div class="flex items-baseline justify-between gap-3">
        <h2 class="text-base font-bold tracking-tight text-ink-900 uppercase">Images</h2>
        <Show when={!assets.loading}>
          <span class="font-mono text-xs text-steel-500">
            {(assets() ?? []).length} of unlimited · 5 MB per image · 50 MB per
            config
          </span>
        </Show>
      </div>

      {/* Upload zone — only rendered when the user can write */}
      <Show when={props.canEdit}>
        <label
          onDragEnter={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragOver={(e) => {
            e.preventDefault()
            setDragOver(true)
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={onDrop}
          class={`flex cursor-pointer flex-col items-center justify-center rounded-none border-2 border-dashed px-6 py-10 text-center transition-colors ${
            dragOver()
              ? 'border-ink-900 bg-steel-50'
              : 'border-steel-300 bg-white hover:border-steel-400'
          }`}
        >
          <Icon
            path={arrowUpTray}
            class="h-7 w-7 text-steel-400"
          />
          <p class="mt-3 text-sm font-medium text-ink-900">
            {uploading() ? 'Uploading…' : 'Drop images or click to upload'}
          </p>
          <p class="mt-1 text-xs text-steel-500">
            PNG, JPG, WebP · up to 5 MB each
          </p>
          <input
            type="file"
            accept={ACCEPTED_TYPES.join(',')}
            multiple
            onChange={onInputChange}
            disabled={uploading()}
            class="sr-only"
          />
        </label>

        <Show when={uploadError()}>
          <p class="text-sm text-red-600">⚠ {uploadError()}</p>
        </Show>
      </Show>

      {/* Gallery grid */}
      <Show
        when={!assets.loading}
        fallback={
          <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <For each={[0, 1, 2, 3]}>
              {() => (
                <div class="aspect-video rounded-none bg-steel-100" />
              )}
            </For>
          </div>
        }
      >
        <Show
          when={(assets() ?? []).length > 0}
          fallback={
            <div class="rounded-none border border-dashed border-steel-200 bg-steel-50 px-6 py-12 text-center text-sm text-steel-500">
              <Icon
                path={photo}
                class="mx-auto h-6 w-6 text-steel-400"
              />
              <p class="mt-3">No images yet.</p>
              <Show when={!props.canEdit}>
                <p class="mt-1 text-xs">
                  A Pro member of this collection can add briefing graphics
                  here.
                </p>
              </Show>
            </div>
          }
        >
          <ul class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            <For each={assets() ?? []}>
              {(asset) => (
                <li class="group relative overflow-hidden rounded-none border border-steel-200 bg-steel-50">
                  <button
                    type="button"
                    onClick={() => setLightbox(asset)}
                    class="block aspect-video w-full overflow-hidden"
                  >
                    <img
                      src={asset.viewUrl}
                      alt={asset.filename}
                      loading="lazy"
                      class="h-full w-full object-cover transition-transform group-hover:scale-105"
                    />
                  </button>
                  <div class="flex items-center justify-between gap-2 px-3 py-2 text-xs">
                    <div class="min-w-0">
                      <div class="truncate font-medium text-ink-900">
                        {asset.filename}
                      </div>
                      <div class="font-mono text-steel-500">
                        {formatSize(asset.sizeBytes)}
                        <Show when={asset.uploaderUsername}>
                          {' · '}
                          {asset.uploaderUsername}
                        </Show>
                      </div>
                    </div>
                    <Show when={props.canEdit}>
                      <button
                        type="button"
                        onClick={() => void handleDelete(asset)}
                        title="Remove image"
                        aria-label="Remove image"
                        class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-none text-steel-400 hover:bg-red-50 hover:text-red-700"
                      >
                        <Icon
                          path={xMark}
                          class="h-4 w-4"
                        />
                      </button>
                    </Show>
                  </div>
                </li>
              )}
            </For>
          </ul>
        </Show>
      </Show>

      {/* Lightbox */}
      <Show when={lightbox()}>
        {(modAccessor) => (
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
              src={modAccessor().viewUrl}
              alt={modAccessor().filename}
              onClick={(e) => e.stopPropagation()}
              class="max-h-[90vh] max-w-[90vw] rounded-none object-contain shadow-2xl"
            />
          </div>
        )}
      </Show>
    </section>
  )
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`
}
