import { Icon } from 'solid-heroicons'
import { chevronDown } from 'solid-heroicons/outline'
import {
  createMemo,
  createSignal,
  For,
  onCleanup,
  onMount,
  Show,
} from 'solid-js'

import type { KnownScenario } from '../../data/configs'
import { VANILLA_SCENARIOS } from '../../data/vanilla-scenarios'

interface ScenarioPickerProps {
  value: string
  onChange: (value: string) => void
  knownScenarios: KnownScenario[]
}

interface ScenarioGroup {
  label: string
  scenarios: Array<{ name: string; gameId: string }>
}

export function ScenarioPicker(props: ScenarioPickerProps) {
  const [open, setOpen] = createSignal(false)
  const [filter, setFilter] = createSignal('')
  let containerEl: HTMLDivElement | undefined

  // Close the menu when clicking outside.
  function onDocClick(e: MouseEvent) {
    if (!containerEl || !open()) return
    if (e.target instanceof Node && !containerEl.contains(e.target)) {
      setOpen(false)
    }
  }
  onMount(() => document.addEventListener('mousedown', onDocClick))
  onCleanup(() => document.removeEventListener('mousedown', onDocClick))

  const groups = createMemo<ScenarioGroup[]>(() => {
    const out: ScenarioGroup[] = []
    out.push({
      label: 'Official scenarios',
      scenarios: VANILLA_SCENARIOS.map((s) => ({
        name: s.name,
        gameId: s.gameId,
      })),
    })
    for (const mod of props.knownScenarios) {
      out.push({
        label: `From mod · ${mod.modName}`,
        scenarios: mod.scenarios.map((s) => ({
          name: s.name,
          gameId: s.gameId,
        })),
      })
    }
    return out
  })

  const filteredGroups = createMemo(() => {
    const q = filter().trim().toLowerCase()
    if (q === '') return groups()
    return groups()
      .map((g) => ({
        ...g,
        scenarios: g.scenarios.filter(
          (s) =>
            s.name.toLowerCase().includes(q) ||
            s.gameId.toLowerCase().includes(q),
        ),
      }))
      .filter((g) => g.scenarios.length > 0)
  })

  function pick(gameId: string) {
    props.onChange(gameId)
    setOpen(false)
    setFilter('')
  }

  return (
    <div
      ref={containerEl}
      class="relative"
    >
      <div class="flex gap-2">
        <input
          type="text"
          value={props.value}
          onInput={(e) => props.onChange(e.currentTarget.value)}
          placeholder="{HASH}Missions/YourScenario.conf"
          class="border-steel-300 text-ink-900 focus:border-ink-900 w-full rounded-md border bg-white px-4 py-2.5 font-mono text-xs focus:outline-none"
        />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          class="border-steel-300 text-steel-700 hover:bg-steel-100 inline-flex shrink-0 items-center gap-1 rounded-md border bg-white px-3 py-2 text-xs font-medium"
        >
          Pick scenario
          <Icon
            path={chevronDown}
            class={`h-3.5 w-3.5 transition-transform ${open() ? 'rotate-180' : ''}`}
          />
        </button>
      </div>

      <Show when={open()}>
        <div class="border-steel-300 absolute right-0 z-30 mt-2 w-[28rem] max-w-[calc(100vw-3rem)] overflow-hidden rounded-md border bg-white shadow-xl">
          <div class="border-steel-200 bg-steel-50 border-b px-3 py-2">
            <input
              type="text"
              value={filter()}
              onInput={(e) => setFilter(e.currentTarget.value)}
              placeholder="Filter…"
              class="border-steel-300 text-ink-900 focus:border-ink-900 w-full rounded-md border bg-white px-3 py-1.5 text-xs focus:outline-none"
              autofocus
            />
          </div>
          <div class="max-h-80 overflow-auto">
            <For each={filteredGroups()}>
              {(group) => (
                <div class="border-steel-200 border-b last:border-b-0">
                  <div class="tac-label bg-steel-50 text-steel-500 px-4 py-1.5">
                    {group.label} · {group.scenarios.length}
                  </div>
                  <ul>
                    <For each={group.scenarios}>
                      {(scenario) => {
                        const isActive = () => props.value === scenario.gameId
                        return (
                          <li>
                            <button
                              type="button"
                              onClick={() => pick(scenario.gameId)}
                              class={`w-full border-l-2 px-4 py-2 text-left transition-colors ${
                                isActive()
                                  ? 'border-l-olive-600 bg-olive-100'
                                  : 'hover:bg-steel-100 border-l-transparent'
                              }`}
                            >
                              <div class="flex items-baseline justify-between gap-3">
                                <span class="text-ink-900 truncate text-sm font-medium">
                                  {scenario.name}
                                </span>
                                <Show when={isActive()}>
                                  <span class="tac-label shrink-0 rounded-md border border-olive-600 px-1.5 py-0.5 text-olive-700">
                                    Active
                                  </span>
                                </Show>
                              </div>
                              <div class="text-steel-500 mt-0.5 truncate font-mono text-[11px]">
                                {scenario.gameId}
                              </div>
                            </button>
                          </li>
                        )
                      }}
                    </For>
                  </ul>
                </div>
              )}
            </For>
            <Show when={filteredGroups().length === 0}>
              <div class="text-steel-500 px-4 py-6 text-center text-xs">
                No matches. Custom paths can still be typed in the input above.
              </div>
            </Show>
          </div>
          <div class="border-steel-200 bg-steel-50 text-steel-500 border-t px-4 py-2 text-[11px]">
            Don't see a mod scenario? Look the mod up under{' '}
            <span class="text-steel-700 font-medium">Mods</span> first.
          </div>
        </div>
      </Show>
    </div>
  )
}
