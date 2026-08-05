import { A } from '@solidjs/router'
import { Icon } from 'solid-heroicons'
import { lockClosed } from 'solid-heroicons/outline'
import { createSignal, For, Show } from 'solid-js'

import { renderGuideHtml } from '../../utils/render-guide'

type Tab = 'write' | 'preview'

interface ToolbarAction {
  label: string
  title: string
  apply: (selection: SelectionRange, value: string) => Edit
}

interface SelectionRange {
  start: number
  end: number
}

interface Edit {
  next: string
  selStart: number
  selEnd: number
}

function wrap(prefix: string, suffix: string = prefix) {
  return (sel: SelectionRange, value: string): Edit => {
    const selected = value.slice(sel.start, sel.end)
    const inserted = `${prefix}${selected || 'text'}${suffix}`
    const next = value.slice(0, sel.start) + inserted + value.slice(sel.end)
    const innerStart = sel.start + prefix.length
    const innerEnd = innerStart + (selected ? selected.length : 4)
    return { next, selStart: innerStart, selEnd: innerEnd }
  }
}

function prefixLine(linePrefix: string) {
  return (sel: SelectionRange, value: string): Edit => {
    // Move to the start of the current line, then insert the prefix.
    const lineStart = value.lastIndexOf('\n', sel.start - 1) + 1
    const next = `${value.slice(0, lineStart)}${linePrefix}${value.slice(lineStart)}`
    const offset = linePrefix.length
    return { next, selStart: sel.start + offset, selEnd: sel.end + offset }
  }
}

const TOOLBAR: ToolbarAction[] = [
  { label: 'B', title: 'Bold', apply: wrap('**') },
  { label: 'I', title: 'Italic', apply: wrap('*') },
  { label: 'H', title: 'Heading', apply: prefixLine('## ') },
  { label: '• List', title: 'Bulleted list', apply: prefixLine('- ') },
  {
    label: '🔗 Link',
    title: 'Link',
    apply: (sel, value) => {
      const selected = value.slice(sel.start, sel.end) || 'link text'
      const inserted = `[${selected}](https://)`
      const next = value.slice(0, sel.start) + inserted + value.slice(sel.end)
      const urlStart = sel.start + selected.length + 3 // "[selected](" length up to start of url
      return {
        next,
        selStart: urlStart,
        selEnd: urlStart + 8, // selects "https://" so they can paste over it
      }
    },
  },
]

export function CampaignGuideEditor(props: {
  value: string
  onChange: (value: string) => void
  canEdit: boolean
}) {
  const [tab, setTab] = createSignal<Tab>('write')
  let textareaEl: HTMLTextAreaElement | undefined

  function applyAction(action: ToolbarAction) {
    if (!textareaEl) return
    const sel: SelectionRange = {
      start: textareaEl.selectionStart ?? props.value.length,
      end: textareaEl.selectionEnd ?? props.value.length,
    }
    const edit = action.apply(sel, props.value)
    props.onChange(edit.next)
    // Restore selection after the next tick so the textarea has the new value.
    queueMicrotask(() => {
      if (!textareaEl) return
      textareaEl.focus()
      textareaEl.setSelectionRange(edit.selStart, edit.selEnd)
    })
  }

  const renderedHtml = () => renderGuideHtml(props.value)

  return (
    <Show
      when={props.canEdit}
      fallback={<UpgradeOverlay />}
    >
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <div class="border-steel-300 bg-steel-50 inline-flex rounded-none border p-0.5">
            <TabButton
              active={tab() === 'write'}
              onClick={() => setTab('write')}
              label="Write"
            />
            <TabButton
              active={tab() === 'preview'}
              onClick={() => setTab('preview')}
              label="Preview"
            />
          </div>
          <Show when={tab() === 'write'}>
            <div class="flex flex-wrap gap-1">
              <For each={TOOLBAR}>
                {(action) => (
                  <button
                    type="button"
                    title={action.title}
                    onClick={() => applyAction(action)}
                    class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border bg-white px-2 py-1 text-xs font-medium"
                  >
                    {action.label}
                  </button>
                )}
              </For>
            </div>
          </Show>
        </div>

        <Show when={tab() === 'write'}>
          <textarea
            ref={textareaEl}
            value={props.value}
            onInput={(e) => props.onChange(e.currentTarget.value)}
            placeholder="## Briefing&#10;&#10;What players should know before they spawn…"
            rows={14}
            class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full resize-y rounded-none border bg-white px-4 py-3 font-mono text-sm focus:outline-none"
          />
        </Show>

        <Show when={tab() === 'preview'}>
          <div
            class="prose-guide border-steel-300 text-ink-800 min-h-[14rem] rounded-none border bg-white px-5 py-4 text-sm leading-relaxed"
            // Safe: marked output + DOMPurify whitelist.
            innerHTML={renderedHtml()}
          />
        </Show>

        <p class="text-steel-400 text-xs">
          Markdown supported · Bold **text** · Italic *text* · ## Heading · -
          List · [link](url)
        </p>
      </div>
    </Show>
  )
}

function TabButton(props: {
  active: boolean
  onClick: () => void
  label: string
}) {
  return (
    <button
      type="button"
      onClick={() => props.onClick()}
      class={`rounded-none px-3 py-1.5 text-xs font-medium transition-colors ${
        props.active
          ? 'text-ink-900 bg-white shadow-sm'
          : 'text-steel-500 hover:text-steel-700'
      }`}
    >
      {props.label}
    </button>
  )
}

function UpgradeOverlay() {
  return (
    <div class="border-steel-300 bg-steel-50 rounded-none border border-dashed p-8 text-center">
      <div class="bg-ink-900 mx-auto flex h-12 w-12 items-center justify-center rounded-none text-olive-300">
        <Icon
          path={lockClosed}
          class="h-6 w-6"
        />
      </div>
      <p class="tac-label mt-4 inline-flex items-center gap-1.5 border border-olive-600 px-2.5 py-1 text-olive-700">
        Pro feature
      </p>
      <h3 class="text-ink-900 mt-3 text-lg font-bold tracking-tight">
        Campaign guides need full access
      </h3>
      <p class="text-steel-600 mx-auto mt-2 max-w-md text-sm">
        Plan briefings, rules of engagement, and after-action notes right next
        to the config. Free during your trial — after that, Pro is a one-time
        $20, yours forever.
      </p>
      <A
        href="/checkout"
        class="bg-ink-900 hover:bg-ink-800 mt-6 inline-flex items-center gap-2 rounded-none px-5 py-2.5 text-sm font-medium text-white"
      >
        Get Pro
      </A>
    </div>
  )
}
