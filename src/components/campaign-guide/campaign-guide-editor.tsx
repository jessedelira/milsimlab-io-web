import { A } from '@solidjs/router'
import DOMPurify from 'dompurify'
import { marked } from 'marked'
import { createSignal, For, Show } from 'solid-js'
import { Icon } from 'solid-heroicons'
import { lockClosed } from 'solid-heroicons/outline'

marked.setOptions({ gfm: true, breaks: true })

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
    return {
      next,
      selStart: sel.start + offset,
      selEnd: sel.end + offset,
    }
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

  const renderedHtml = () => {
    if (props.value.trim() === '') {
      return '<p class="text-gray-400 italic">Nothing to preview yet.</p>'
    }
    const raw = marked.parse(props.value, { async: false }) as string
    return DOMPurify.sanitize(raw)
  }

  return (
    <Show
      when={props.canEdit}
      fallback={<UpgradeOverlay />}
    >
      <div class="space-y-3">
        <div class="flex items-center justify-between">
          <div class="inline-flex rounded-full border border-gray-200 bg-gray-50 p-0.5">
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
                    class="rounded-md border border-gray-200 bg-white px-2 py-1 text-xs font-medium text-gray-700 hover:bg-gray-50"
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
            class="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-3 font-mono text-sm text-gray-900 placeholder-gray-400 focus:border-gray-900 focus:outline-none"
          />
        </Show>

        <Show when={tab() === 'preview'}>
          <div
            class="prose-guide min-h-[14rem] rounded-xl border border-gray-200 bg-white px-5 py-4 text-sm leading-relaxed text-gray-800"
            // Safe: marked output + DOMPurify whitelist.
            innerHTML={renderedHtml()}
          />
        </Show>

        <p class="text-xs text-gray-400">
          Markdown supported · Bold **text** · Italic *text* · ## Heading · - List · [link](url)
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
      class={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
        props.active
          ? 'bg-white text-gray-900 shadow-sm'
          : 'text-gray-500 hover:text-gray-700'
      }`}
    >
      {props.label}
    </button>
  )
}

function UpgradeOverlay() {
  return (
    <div class="rounded-2xl border border-dashed border-emerald-300 bg-gradient-to-br from-emerald-50 to-white p-8 text-center">
      <div class="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700">
        <Icon
          path={lockClosed}
          class="h-6 w-6"
        />
      </div>
      <p class="mt-4 inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-semibold tracking-wide text-emerald-700 uppercase">
        Pro feature
      </p>
      <h3 class="mt-3 text-lg font-semibold text-gray-900">
        Campaign guides are part of Pro
      </h3>
      <p class="mx-auto mt-2 max-w-md text-sm text-gray-600">
        Plan briefings, rules of engagement, and after-action notes right next
        to the config. Available on Pro and Community plans.
      </p>
      <A
        href="/checkout?tier=pro"
        class="mt-6 inline-flex items-center gap-2 rounded-full bg-gray-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
      >
        Upgrade to Pro
      </A>
    </div>
  )
}
