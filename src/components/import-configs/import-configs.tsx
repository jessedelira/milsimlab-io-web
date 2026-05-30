import { useNavigate } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import {
  arrowUpTray,
  check,
  exclamationTriangle,
  xMark,
} from 'solid-heroicons/outline'
import { createSignal, For, Show } from 'solid-js'

import { createConfig } from '../../api/services/configs.service'
import {
  normalizeServerConfig,
  type ServerConfigData,
} from '../../data/configs'

const MAX_FILE_BYTES = 1024 * 1024 // 1 MB

type RowStatus = 'pending' | 'importing' | 'success' | 'skipped' | 'error'

interface ImportRow {
  fileName: string
  status: RowStatus
  message: string
}

interface ParsedFile {
  fileName: string
  parsed: ServerConfigData
}

interface ParseFailure {
  fileName: string
  reason: string
}

interface ImportConfigsModalProps {
  onClose: () => void
  onImported: () => void
}

export function ImportConfigsModal(props: ImportConfigsModalProps) {
  const navigate = useNavigate()
  const [rows, setRows] = createSignal<ImportRow[]>([])
  const [isImporting, setIsImporting] = createSignal(false)
  const [batchDone, setBatchDone] = createSignal(false)
  const [hitSlotLimit, setHitSlotLimit] = createSignal(false)
  const [successCount, setSuccessCount] = createSignal(0)
  const [totalCount, setTotalCount] = createSignal(0)
  const [isDragging, setIsDragging] = createSignal(false)

  function updateRow(index: number, patch: Partial<ImportRow>) {
    setRows((prev) => {
      const next = prev.slice()
      next[index] = { ...next[index], ...patch }
      return next
    })
  }

  async function readFile(file: File): Promise<string> {
    return await file.text()
  }

  function deriveName(parsed: ServerConfigData, fileName: string): string {
    const fromGame = parsed.game?.name?.trim()
    if (fromGame) return fromGame
    return fileName.replace(/\.json$/i, '')
  }

  function isReforgerConfig(value: unknown): value is ServerConfigData {
    if (!value || typeof value !== 'object') return false
    const game = (value as { game?: unknown }).game
    return !!game && typeof game === 'object'
  }

  // The API returns a 402 with this copy when a read-only account (trial
  // ended, no subscription) tries to create a config. We stop the batch and
  // prompt them to subscribe.
  function isSlotLimitError(message: string): boolean {
    return /trial has ended|subscribe to/i.test(message)
  }

  async function handleFiles(fileList: FileList | File[]) {
    if (isImporting()) return
    const files = Array.from(fileList)
    if (files.length === 0) return

    // Pre-process: parse & validate every file up front, so the UI lists
    // each row with its eventual status. Invalid rows are marked "skipped"
    // immediately; valid ones move to "pending" and are imported in order.
    const initialRows: ImportRow[] = []
    const toImport: ParsedFile[] = []
    const failures: ParseFailure[] = []

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.json')) {
        failures.push({
          fileName: file.name,
          reason: 'Only .json files are supported, skipped.',
        })
        continue
      }
      if (file.size > MAX_FILE_BYTES) {
        failures.push({
          fileName: file.name,
          reason: 'File is larger than 1 MB, skipped.',
        })
        continue
      }
      let text: string
      try {
        text = await readFile(file)
      } catch {
        failures.push({
          fileName: file.name,
          reason: "Couldn't read the file, skipped.",
        })
        continue
      }
      let parsed: unknown
      try {
        parsed = JSON.parse(text)
      } catch {
        failures.push({
          fileName: file.name,
          reason: "Couldn't parse, skipped.",
        })
        continue
      }
      if (!isReforgerConfig(parsed)) {
        failures.push({
          fileName: file.name,
          reason: "Doesn't look like a Reforger serverconfig, skipped.",
        })
        continue
      }
      toImport.push({ fileName: file.name, parsed })
    }

    // Build initial display order: keep the user-provided order, with each
    // file slotted as either pending (valid) or skipped (invalid).
    const failureByName = new Map(failures.map((f) => [f.fileName, f]))
    const validByName = new Map(toImport.map((p) => [p.fileName, p]))
    for (const file of files) {
      const fail = failureByName.get(file.name)
      if (fail) {
        initialRows.push({
          fileName: file.name,
          status: 'skipped',
          message: fail.reason,
        })
        failureByName.delete(file.name)
        continue
      }
      if (validByName.has(file.name)) {
        initialRows.push({
          fileName: file.name,
          status: 'pending',
          message: '',
        })
        // Note: we don't delete from validByName because we iterate `toImport`
        // separately below for the actual import sequence.
      }
    }

    setRows(initialRows)
    setTotalCount(toImport.length)
    setSuccessCount(0)
    setHitSlotLimit(false)
    setBatchDone(false)

    if (toImport.length === 0) {
      setBatchDone(true)
      return
    }

    setIsImporting(true)

    // Sequentially import valid files. Index into `rows()` is computed by
    // matching filename + 'pending' status to avoid mismatches with skipped
    // rows interleaved in the list.
    let succeeded = 0
    let stopped = false
    for (const item of toImport) {
      if (stopped) break

      const idx = rows().findIndex(
        (r) => r.fileName === item.fileName && r.status === 'pending',
      )
      if (idx === -1) continue

      updateRow(idx, { status: 'importing', message: 'Importing...' })

      try {
        const created = await createConfig({
          name: deriveName(item.parsed, item.fileName),
          description: '',
          status: 'draft',
          // Backfill any missing fields with template defaults so the editor
          // never crashes on a JSON that omitted optional keys.
          serverConfig: normalizeServerConfig(item.parsed),
          campaignGuide: '',
        })
        updateRow(idx, {
          status: 'success',
          message: `Imported as "${created.name}".`,
        })
        succeeded++
        setSuccessCount(succeeded)
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Import failed.'
        if (isSlotLimitError(message)) {
          updateRow(idx, { status: 'error', message })
          setHitSlotLimit(true)
          stopped = true
          break
        }
        updateRow(idx, { status: 'error', message })
      }
    }

    setIsImporting(false)
    setBatchDone(true)

    // If anything imported, the caller's list is now stale.
    if (succeeded > 0) props.onImported()
  }

  function onInputChange(e: Event) {
    const target = e.currentTarget as HTMLInputElement
    if (target.files) void handleFiles(target.files)
    // Reset so re-selecting the same files triggers change again.
    target.value = ''
  }

  function onDrop(e: DragEvent) {
    e.preventDefault()
    setIsDragging(false)
    if (!e.dataTransfer) return
    void handleFiles(e.dataTransfer.files)
  }

  function onDragOver(e: DragEvent) {
    e.preventDefault()
    setIsDragging(true)
  }

  function onDragLeave(e: DragEvent) {
    e.preventDefault()
    setIsDragging(false)
  }

  function handleClose() {
    if (isImporting()) return
    props.onClose()
  }

  function handleUpgrade() {
    navigate('/checkout?tier=pro')
  }

  return (
    <div class="fixed inset-0 z-50 flex items-center justify-center px-4">
      <div
        class="fixed inset-0 bg-black/40 backdrop-blur-sm"
        onClick={handleClose}
      />

      <div class="relative z-50 flex max-h-[85vh] w-full max-w-lg flex-col overflow-hidden rounded-none border border-steel-300 bg-white shadow-xl">
        {/* Header */}
        <div class="flex items-start justify-between border-b border-steel-200 px-6 py-5">
          <div>
            <h2 class="text-xl font-extrabold tracking-tight text-ink-900 uppercase">
              Import configs
            </h2>
            <p class="mt-1 text-sm text-steel-600">
              Drop a batch of <code class="font-mono text-xs">serverconfig.json</code>{' '}
              files to create one config per file.
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            disabled={isImporting()}
            class="rounded-none p-1.5 text-steel-400 hover:bg-steel-100 hover:text-steel-700 disabled:cursor-not-allowed disabled:opacity-50"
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
          <Show when={rows().length === 0}>
            <Dropzone
              isDragging={isDragging()}
              onDrop={onDrop}
              onDragOver={onDragOver}
              onDragLeave={onDragLeave}
              onInputChange={onInputChange}
            />
          </Show>

          <Show when={rows().length > 0}>
            <ul class="space-y-2">
              <For each={rows()}>
                {(row) => <ImportRowItem row={row} />}
              </For>
            </ul>

            <Show when={hitSlotLimit()}>
              <div class="mt-5 rounded-none border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                <p class="font-semibold">
                  Imported {successCount()} of {totalCount()}.
                </p>
                <p class="mt-0.5">
                  Your trial has ended, subscribe to import the rest.
                </p>
                <button
                  type="button"
                  onClick={handleUpgrade}
                  class="mt-3 inline-flex items-center gap-2 rounded-none bg-ink-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-ink-800"
                >
                  Upgrade to Pro
                </button>
              </div>
            </Show>

            <Show when={batchDone() && !hitSlotLimit() && totalCount() > 0}>
              <div class="mt-5 rounded-none border border-olive-300 bg-olive-100 px-4 py-3 text-sm text-olive-800">
                <p class="font-semibold">
                  Imported {successCount()} of {totalCount()}.
                </p>
              </div>
            </Show>
          </Show>
        </div>

        {/* Footer */}
        <div class="flex items-center justify-end gap-2 border-t border-steel-200 bg-steel-50 px-6 py-4">
          <Show when={!batchDone()}>
            <button
              type="button"
              onClick={handleClose}
              disabled={isImporting()}
              class="rounded-none border border-steel-300 bg-white px-4 py-2 text-sm font-medium text-steel-700 hover:bg-steel-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
          </Show>
          <Show when={batchDone()}>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="rounded-none bg-ink-900 px-5 py-2 text-sm font-medium text-white hover:bg-ink-800"
            >
              Done
            </button>
          </Show>
        </div>
      </div>
    </div>
  )
}

function Dropzone(props: {
  isDragging: boolean
  onDrop: (e: DragEvent) => void
  onDragOver: (e: DragEvent) => void
  onDragLeave: (e: DragEvent) => void
  onInputChange: (e: Event) => void
}) {
  return (
    <label
      onDrop={(e) => props.onDrop(e)}
      onDragOver={(e) => props.onDragOver(e)}
      onDragLeave={(e) => props.onDragLeave(e)}
      class={`flex cursor-pointer flex-col items-center justify-center rounded-none border-2 border-dashed px-6 py-10 text-center transition-colors ${
        props.isDragging
          ? 'border-ink-900 bg-steel-50'
          : 'border-steel-300 bg-white hover:bg-steel-50'
      }`}
    >
      <div class="flex h-12 w-12 items-center justify-center rounded-none bg-steel-100 text-steel-600">
        <Icon
          path={arrowUpTray}
          class="h-6 w-6"
        />
      </div>
      <p class="mt-4 text-sm font-medium text-ink-900">
        Drop <code class="font-mono text-xs">.json</code> files here
      </p>
      <p class="mt-1 text-xs text-steel-500">or click to choose files</p>
      <p class="mt-3 text-[11px] text-steel-400">
        Up to 1 MB per file. One config will be created per file.
      </p>
      <input
        type="file"
        multiple
        accept="application/json,.json"
        class="hidden"
        onChange={(e) => props.onInputChange(e)}
      />
    </label>
  )
}

function ImportRowItem(props: { row: ImportRow }) {
  const tone = () => {
    switch (props.row.status) {
      case 'success':
        return 'border-olive-300 bg-olive-100 text-olive-800'
      case 'skipped':
        return 'border-amber-200 bg-amber-50 text-amber-900'
      case 'error':
        return 'border-red-200 bg-red-50 text-red-900'
      case 'importing':
        return 'border-steel-300 bg-steel-50 text-ink-900'
      default:
        return 'border-steel-200 bg-white text-steel-700'
    }
  }
  return (
    <li
      class={`flex items-start gap-3 rounded-none border px-3 py-2 text-sm ${tone()}`}
    >
      <StatusGlyph status={props.row.status} />
      <div class="min-w-0 flex-1">
        <div class="truncate font-medium">{props.row.fileName}</div>
        <Show when={props.row.message}>
          <div class="mt-0.5 truncate text-xs opacity-80">
            {props.row.message}
          </div>
        </Show>
      </div>
    </li>
  )
}

function StatusGlyph(props: { status: RowStatus }) {
  return (
    <div class="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center">
      <Show when={props.status === 'success'}>
        <Icon
          path={check}
          class="h-4 w-4 text-olive-700"
        />
      </Show>
      <Show when={props.status === 'skipped' || props.status === 'error'}>
        <Icon
          path={exclamationTriangle}
          class="h-4 w-4"
        />
      </Show>
      <Show when={props.status === 'importing'}>
        <span class="inline-block h-3 w-3 animate-spin rounded-none border-2 border-steel-400 border-t-transparent" />
      </Show>
      <Show when={props.status === 'pending'}>
        <span class="inline-block h-2 w-2 rounded-none bg-steel-300" />
      </Show>
    </div>
  )
}
