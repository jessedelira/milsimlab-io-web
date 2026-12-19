import { useBeforeLeave, useNavigate, useParams } from '@solidjs/router'
import type { JSX } from '@solidjs/web'
import {
  createContext,
  createEffect,
  createMemo,
  createSignal,
  createStore,
  For,
  Loading,
  onCleanup,
  onSettled,
  Show,
  useContext,
  type Accessor,
  type Setter,
  type StoreSetter,
} from 'solid-js'

import {
  importConfigToCollection,
  listCollections,
} from '../api/services/collections.service'
import {
  getConfig as fetchConfig,
  updateConfig,
} from '../api/services/configs.service'
import { ConfigHistoryModal } from '../components/config-history/config-history'
import {
  Icon,
  adjustmentsHorizontal,
  arrowLeft,
  arrowTopRightOnSquare,
  bars_3,
  check,
  chevronRight,
  clipboard,
  clock,
  cog,
  exclamationCircle,
  eye,
  eyeSlash,
  globeAlt,
  informationCircle,
  lockClosed,
  magnifyingGlass,
  plus,
  puzzlePiece,
  serverStack,
  xMark,
  type IconDefinition,
} from '../components/icon'
import { ScenarioPicker } from '../components/scenario-picker/scenario-picker'
import { WorkshopLookup } from '../components/workshop-lookup/workshop-lookup'
import { useAuth } from '../contexts/auth-context'
import {
  normalizeServerConfig,
  type ConfigStatus,
  type KnownScenario,
  type SavedConfigDetail,
  type ServerConfigData,
} from '../data/configs'
import { FIELD_DOCS, REFORGER_DOCS_URL } from '../data/field-docs'
import { hasFullAccess } from '../utils/access'

type Section = 'general' | 'network' | 'rcon' | 'game' | 'mods' | 'operating'

interface NavItem {
  id: Section
  label: string
  icon: IconDefinition
}

const NAV_ITEMS: NavItem[] = [
  { id: 'general', label: 'General', icon: cog },
  { id: 'network', label: 'Network', icon: globeAlt },
  { id: 'rcon', label: 'RCON', icon: lockClosed },
  { id: 'game', label: 'Game', icon: serverStack },
  { id: 'mods', label: 'Mods', icon: puzzlePiece },
  { id: 'operating', label: 'Operating', icon: adjustmentsHorizontal },
]

export interface MetaState {
  name: string
  description: string
  status: ConfigStatus
}

interface FieldContextValue {
  errors: Accessor<Record<string, string>>
  setFocused: (path: string | undefined) => void
  isPeekHidden: (path: string) => boolean
  togglePeek: (path: string) => void
  activeSection: Accessor<Section>
}

// Paths whose JSON-pane value is masked by default until the user clicks the
// eye toggle next to the matching form field. Purely a client-side display
// guard against screenshare/screenshot leaks, the underlying form state and
// saved serverConfig always hold the real value.
const PEEKABLE_PASSWORD_PATHS = [
  'game.password',
  'game.passwordAdmin',
  'rcon.password',
] as const

const FieldContext = createContext<FieldContextValue>()

function useFieldContext() {
  return useContext(FieldContext)
}

/** Platforms a config advertises, derived from `game.crossPlatform`. */
function supportedPlatformsFor(crossPlatform: boolean): string[] {
  return crossPlatform
    ? ['PLATFORM_PC', 'PLATFORM_XBL', 'PLATFORM_PSN']
    : ['PLATFORM_PC']
}

/**
 * Validate the meta + serverConfig against the constraints documented at
 * https://community.bistudio.com/wiki/Arma_Reforger:Server_Config.
 * Returns a map of JSON path → error message. Empty map = valid.
 */
function validate(
  meta: MetaState,
  config: ServerConfigData,
): Record<string, string> {
  const e: Record<string, string> = {}
  const inPortRange = (n: number) => Number.isFinite(n) && n >= 1 && n <= 65535
  // Defensive, any nested field could legitimately be missing on a config
  // that predates normalization-on-load. Crashing validate would crash the
  // entire editor render tree and leave the page stuck on "Loading config…".
  const str = (v: string | undefined | null): string => (v ?? '').trim()

  // Meta (MilSimLab-only)
  if (!str(meta.name)) e['meta.name'] = 'Name is required.'
  else if (meta.name.length > 120) e['meta.name'] = 'Keep under 120 characters.'

  // Network
  if (!inPortRange(config.bindPort))
    e['bindPort'] = 'Must be between 1 and 65535.'
  if (!inPortRange(config.publicPort))
    e['publicPort'] = 'Must be between 1 and 65535.'

  // A2S
  if (!str(config.a2s?.address)) e['a2s.address'] = 'Required.'
  if (!inPortRange(config.a2s?.port))
    e['a2s.port'] = 'Must be between 1 and 65535.'

  // RCON
  if (!str(config.rcon?.address)) e['rcon.address'] = 'Required.'
  if (!inPortRange(config.rcon?.port))
    e['rcon.port'] = 'Must be between 1 and 65535.'
  const rconPassword = config.rcon?.password ?? ''
  if (!rconPassword) {
    e['rcon.password'] = 'Required for RCON to start.'
  } else if (rconPassword.length < 3) {
    e['rcon.password'] = 'Must be at least 3 characters.'
  } else if (/\s/.test(rconPassword)) {
    e['rcon.password'] = 'Cannot contain spaces.'
  }

  // Game
  const gameName = config.game?.name ?? ''
  if (gameName.length > 100) {
    e['game.name'] = 'Maximum 100 characters.'
  }
  const passwordAdmin = config.game?.passwordAdmin ?? ''
  if (/\s/.test(passwordAdmin)) {
    e['game.passwordAdmin'] = 'Cannot contain spaces.'
  }
  if (!str(config.game?.scenarioId)) {
    e['game.scenarioId'] = 'Required, pick a scenario .conf path.'
  }
  const maxPlayers = config.game?.maxPlayers ?? 0
  if (maxPlayers < 1 || maxPlayers > 128) {
    e['game.maxPlayers'] = 'Must be between 1 and 128.'
  }

  // Mods — Reforger silently fails to load a mod with a malformed ID, so
  // catch empty/invalid rows here instead of letting them save.
  for (const [i, mod] of (config.game?.mods ?? []).entries()) {
    if (!str(mod?.name)) {
      e[`game.mods.${i}.name`] = 'Mod name is required.'
    }
    const modId = str(mod?.modId)
    if (!modId) {
      e[`game.mods.${i}.modId`] = 'Mod ID is required.'
    } else if (!/^[0-9A-F]{16}$/i.test(modId)) {
      e[`game.mods.${i}.modId`] =
        'Must be a 16-character hex ID, e.g. 5965550F24A0C152.'
    }
  }

  // Game properties
  const gp = config.game?.gameProperties
  const maxView = gp?.serverMaxViewDistance ?? 0
  if (maxView < 500 || maxView > 10000) {
    e['game.gameProperties.serverMaxViewDistance'] =
      'Must be between 500 and 10000.'
  }
  const minGrass = gp?.serverMinGrassDistance ?? 0
  if (minGrass !== 0 && (minGrass < 50 || minGrass > 150)) {
    e['game.gameProperties.serverMinGrassDistance'] =
      'Must be 0, or between 50 and 150.'
  }
  const netView = gp?.networkViewDistance ?? 0
  if (netView < 500 || netView > 5000) {
    e['game.gameProperties.networkViewDistance'] =
      'Must be between 500 and 5000.'
  }

  // Operating
  const op = config.operating
  const saveTime = op?.playerSaveTime ?? 0
  if (saveTime < 0) {
    e['operating.playerSaveTime'] = 'Cannot be negative.'
  }
  const slotTimeout = op?.slotReservationTimeout ?? 0
  if (slotTimeout < 5 || slotTimeout > 300) {
    e['operating.slotReservationTimeout'] = 'Must be between 5 and 300.'
  }

  return e
}

export function ConfigDetail() {
  const params = useParams<{ id: string }>()
  const navigate = useNavigate()
  // A failed fetch shows the "not found" card, so the rejection is folded
  // into a value rather than thrown at the reader.
  const configData = createMemo(async () => {
    try {
      return await fetchConfig(params.id)
    } catch {
      return null
    }
  })

  return (
    <Loading
      on={params.id}
      fallback={<DetailLoading />}
    >
      <Show
        keyed
        when={configData()}
        fallback={<NotFoundCard onBack={() => navigate('/home')} />}
      >
        {(loaded) => {
          const initial: SavedConfigDetail = {
            id: loaded.id,
            name: loaded.name,
            description: loaded.description,
            scenario: loaded.scenario,
            scenarioPath: loaded.scenarioPath,
            maxPlayers: loaded.maxPlayers,
            modCount: loaded.modCount,
            crossPlatform: loaded.crossPlatform,
            lastEdited: loaded.lastEdited,
            status: loaded.status,
            collectionId: loaded.collectionId,
            // Backfill missing top-level fields with template defaults so
            // imported configs (which often omit optional keys like
            // game.admins or operating.disableAI) don't crash the editor.
            config: normalizeServerConfig(loaded.config),
            campaignGuide: loaded.campaignGuide,
            knownScenarios: loaded.knownScenarios,
          }
          return (
            <ConfigEditor
              initial={initial}
              mode="edit"
              onBack={() => navigate('/home')}
              onSave={async (meta, config, campaignGuide) => {
                await updateConfig(loaded.id, {
                  name: meta.name,
                  description: meta.description,
                  status: meta.status,
                  serverConfig: config,
                  campaignGuide,
                })
              }}
            />
          )
        }}
      </Show>
    </Loading>
  )
}

function DetailLoading() {
  return (
    <div class="text-steel-500 mx-auto max-w-md px-6 py-24 text-center text-sm">
      Loading config…
    </div>
  )
}

export function ConfigEditor(props: {
  initial: SavedConfigDetail
  onBack: () => void
  mode?: 'edit' | 'create'
  onSave?: (
    meta: MetaState,
    config: ServerConfigData,
    campaignGuide: string,
  ) => void | Promise<void>
  onDiscard?: () => void
  saveLabel?: string
}) {
  const { user } = useAuth()
  const [meta, setMeta] = createStore<MetaState>({
    name: props.initial.name,
    description: props.initial.description,
    status: props.initial.status,
  })
  // `game.supportedPlatforms` is derived from `game.crossPlatform` per the
  // wiki, imported configs can disagree with that rule, so normalize before
  // the first render instead of fixing it up afterwards in an effect (which
  // would show one frame of mismatched JSON).
  const initialConfig = structuredClone(props.initial.config)
  initialConfig.game.supportedPlatforms = supportedPlatformsFor(
    initialConfig.game.crossPlatform,
  )
  const [serverConfig, setServerConfig] =
    createStore<ServerConfigData>(initialConfig)
  const [campaignGuide, setCampaignGuide] = createSignal(
    props.initial.campaignGuide ?? '',
  )
  const [knownScenarios, setKnownScenarios] = createSignal<KnownScenario[]>(
    props.initial.knownScenarios ?? [],
  )
  const [dirty, setDirty] = createSignal(false)
  const [saving, setSaving] = createSignal(false)

  // Losing edits silently is worse than an extra prompt: warn on tab
  // close/refresh while dirty…
  createEffect(
    () => dirty(),
    (isDirty) => {
      if (!isDirty) return
      const warn = (e: BeforeUnloadEvent) => {
        e.preventDefault()
        // Chrome requires returnValue to be set for the prompt to appear.
        e.returnValue = ''
      }
      window.addEventListener('beforeunload', warn)
      return () => window.removeEventListener('beforeunload', warn)
    },
  )

  // …and confirm in-app navigation away (back button, breadcrumb, guide
  // tab) while dirty. retry(true) re-runs the navigation once, skipping
  // this guard.
  useBeforeLeave((e) => {
    // saving() covers create mode, where onSave navigates to the new
    // config's page before setDirty(false) has run.
    if (dirty() && !saving() && !e.defaultPrevented) {
      e.preventDefault()
      if (window.confirm('You have unsaved changes. Leave without saving?')) {
        e.retry(true)
      }
    }
  })
  const [saveError, setSaveError] = createSignal<string | undefined>()
  const [activeSection, setActiveSection] = createSignal<Section>('general')
  const [showHistory, setShowHistory] = createSignal(false)
  const [focusedPath, setFocusedPath] = createSignal<string | undefined>()
  // All three password paths start hidden, the JSON pane masks them as
  // "****" and the form inputs render as type="password" until the user
  // clicks an eye toggle.
  const [hiddenPasswordPaths, setHiddenPasswordPaths] = createSignal<
    Set<string>
  >(new Set(PEEKABLE_PASSWORD_PATHS))
  const isPeekHidden = (path: string) => hiddenPasswordPaths().has(path)
  const togglePeek = (path: string) => {
    setHiddenPasswordPaths((prev) => {
      const next = new Set(prev)
      if (next.has(path)) next.delete(path)
      else next.add(path)
      return next
    })
  }

  const errors = createMemo(() => validate(meta, serverConfig))
  const hasErrors = () => Object.keys(errors()).length > 0
  const errorCount = () => Object.keys(errors()).length

  // Per-section "complete" indicator for the TOC. A section is "complete" when
  // (a) it has zero validation errors and (b) every required field for that
  // section holds a non-empty value. Optional fields don't count.
  const sectionCompleteness = createMemo(() => {
    const errs = errors()
    const errSections = new Set<Section>()
    for (const key of Object.keys(errs)) {
      const s = sectionForErrorKey(key)
      if (s) errSections.add(s)
    }
    const result: Record<Section, boolean> = {
      general: false,
      network: false,
      rcon: false,
      game: false,
      mods: false,
      operating: false,
    }
    // Defensive reads, for a config that was stored before the editor's
    // normalize-on-load fix, any nested field could legitimately be missing.
    // Don't crash the whole memo (which would crash the entire render tree
    // and leave the page stuck on "Loading config…").
    const safe = (v: string | undefined | null) => (v ?? '').trim()
    result.general = !errSections.has('general') && safe(meta.name) !== ''
    result.network =
      !errSections.has('network') && safe(serverConfig.a2s?.address) !== ''
    result.rcon =
      !errSections.has('rcon') &&
      safe(serverConfig.rcon?.address) !== '' &&
      !!serverConfig.rcon?.password
    result.game =
      !errSections.has('game') && safe(serverConfig.game?.scenarioId) !== ''
    // Mods section has no required fields, treat presence of at least one mod
    // as "complete", but never show the section as incomplete on empty.
    result.mods = !errSections.has('mods')
    result.operating = !errSections.has('operating')
    return result
  })

  const canEditCampaignGuide = () => hasFullAccess(user())

  function markDirty() {
    setDirty(true)
  }

  function discard() {
    // Discarding is an explicit choice — don't let the unsaved-changes
    // guard prompt again if onDiscard navigates away.
    setDirty(false)
    if (props.onDiscard) {
      props.onDiscard()
      return
    }
    setMeta(() => ({
      name: props.initial.name,
      description: props.initial.description,
      status: props.initial.status,
    }))
    setServerConfig(() => structuredClone(props.initial.config))
    setCampaignGuide(props.initial.campaignGuide ?? '')
    setDirty(false)
  }

  async function save() {
    if (hasErrors() || saving()) return
    setSaving(true)
    setSaveError(undefined)
    try {
      await props.onSave?.(
        { name: meta.name, description: meta.description, status: meta.status },
        serverConfig,
        campaignGuide(),
      )
      setDirty(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setSaving(false)
    }
  }

  // Scroll-spy: highlight the TOC entry whose section is most in view.
  onSettled(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        // Pick the entry with the largest intersectionRatio that's intersecting.
        let best: IntersectionObserverEntry | null = null
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          if (!best || entry.intersectionRatio > best.intersectionRatio) {
            best = entry
          }
        }
        if (best) {
          const id = best.target.id.replace(/^section-/, '') as Section
          setActiveSection(id)
        }
      },
      // The section that occupies the upper-middle band of the viewport wins.
      { rootMargin: '-20% 0px -60% 0px', threshold: [0, 0.25, 0.5, 1] },
    )
    for (const item of NAV_ITEMS) {
      const el = document.getElementById(`section-${item.id}`)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  })

  function jumpTo(id: Section) {
    const el = document.getElementById(`section-${id}`)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <div class="bg-steel-50 min-h-screen">
      {/* Header bar */}
      <header class="border-steel-200 sticky top-0 z-20 border-b bg-white">
        <div class="mx-auto flex max-w-[1400px] items-center justify-between gap-4 px-6 py-4">
          <div class="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => props.onBack()}
              class="text-steel-600 hover:bg-steel-100 hover:text-ink-900 inline-flex h-9 w-9 items-center justify-center rounded-none bg-white"
              aria-label="Back to configs"
            >
              <Icon
                path={arrowLeft}
                class="h-4 w-4"
              />
            </button>
            <div class="text-steel-500 hidden items-center gap-2 text-sm sm:flex">
              <a
                href="/home"
                class="hover:text-ink-900"
              >
                Configs
              </a>
              <Icon
                path={chevronRight}
                class="h-3.5 w-3.5"
              />
              <span class="text-ink-900 truncate font-medium">
                {meta.name ||
                  (props.mode === 'create' ? 'New config' : meta.name)}
              </span>
            </div>
          </div>

          <div class="flex items-center gap-2">
            <Show when={saveError()}>
              <span
                title={saveError()}
                class="inline-flex items-center rounded-none border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
              >
                {saveError()}
              </span>
            </Show>
            <Show when={hasErrors()}>
              <span
                title="Validation errors must be fixed before saving"
                class="inline-flex items-center rounded-none border border-red-300 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700"
              >
                {errorCount()} {errorCount() === 1 ? 'error' : 'errors'}
              </span>
            </Show>
            <Show when={!hasErrors() && props.mode !== 'create'}>
              <Show
                when={dirty()}
                fallback={
                  <span
                    title="All changes are saved"
                    class="tac-label hidden items-center gap-1 border border-olive-600 px-2.5 py-1 text-olive-700 sm:inline-flex"
                  >
                    <Icon
                      path={check}
                      class="h-3 w-3"
                    />
                    Saved
                  </span>
                }
              >
                <span
                  title="You have unsaved changes"
                  class="tac-label inline-flex items-center gap-1.5 border border-amber-400 bg-amber-50 px-2.5 py-1 text-amber-800"
                >
                  <span class="relative flex h-2 w-2">
                    <span class="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                    <span class="relative inline-flex h-2 w-2 rounded-full bg-amber-500" />
                  </span>
                  Unsaved
                </span>
              </Show>
            </Show>
            <StatusPill status={meta.status} />
            <Show when={props.mode !== 'create'}>
              {/* Same tab strip rendered on /configs/:id/guide so the
                  transition between the two pages is a body swap, not a
                  visual reset. */}
              <div class="border-steel-300 hidden items-center gap-1 rounded-none border bg-white p-0.5 sm:flex">
                <span class="bg-ink-900 rounded-none px-3 py-1 text-xs font-medium text-white">
                  Config
                </span>
                <a
                  href={`/configs/${props.initial.id}/guide`}
                  class="text-steel-700 hover:bg-steel-100 rounded-none px-3 py-1 text-xs font-medium"
                >
                  Operation guide
                </a>
              </div>
            </Show>
            <Show when={props.mode !== 'create'}>
              <button
                type="button"
                onClick={() => setShowHistory(true)}
                title="Revision history"
                aria-label="Revision history"
                class="text-steel-600 hover:bg-steel-100 hover:text-ink-900 hidden h-8 w-8 items-center justify-center rounded-none bg-white sm:inline-flex"
              >
                <Icon
                  path={clock}
                  class="h-4 w-4"
                />
              </button>
            </Show>
            <Show when={props.mode !== 'create' && !props.initial.collectionId}>
              <ShareToCollectionButton configId={props.initial.id} />
            </Show>
            <Show when={props.initial.collectionId}>
              <span
                title="This config lives in a collection. Editing it doesn't affect any personal copy."
                class="tac-label border-steel-300 text-steel-600 inline-flex items-center gap-1 border px-2.5 py-1"
              >
                In collection
              </span>
            </Show>
            <button
              type="button"
              disabled={!dirty()}
              onClick={discard}
              class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border px-4 py-2 text-sm font-medium disabled:cursor-not-allowed disabled:opacity-50"
            >
              Discard
            </button>
            <button
              type="button"
              disabled={
                (props.mode !== 'create' && !dirty()) || hasErrors() || saving()
              }
              onClick={() => void save()}
              title={
                hasErrors()
                  ? 'Fix validation errors before saving'
                  : props.mode !== 'create' && !dirty()
                    ? 'Nothing to save'
                    : (props.saveLabel ?? 'Save changes')
              }
              class="rounded-none bg-olive-600 px-5 py-2 text-sm font-medium text-white hover:bg-olive-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving()
                ? 'Saving…'
                : hasErrors()
                  ? 'Fix errors'
                  : props.mode === 'create'
                    ? (props.saveLabel ?? 'Create config')
                    : !dirty()
                      ? 'Saved'
                      : 'Save changes'}
            </button>
          </div>
        </div>
      </header>

      <Show when={showHistory()}>
        <ConfigHistoryModal
          configId={props.initial.id}
          configName={meta.name}
          onClose={() => setShowHistory(false)}
        />
      </Show>

      {/* Main layout: TOC | long form | JSON pane */}
      <FieldContext
        value={{
          errors,
          setFocused: setFocusedPath,
          isPeekHidden,
          togglePeek,
          activeSection,
        }}
      >
        <div class="mx-auto grid max-w-[1400px] gap-6 px-6 py-8 lg:grid-cols-[170px_1fr_540px]">
          <TableOfContents
            active={activeSection()}
            onJump={jumpTo}
            errors={errors()}
            completeness={sectionCompleteness()}
          />

          <main class="min-w-0 space-y-6">
            <GeneralSection
              meta={meta}
              setMeta={setMeta}
              setDirty={setDirty}
            />
            <NetworkSection
              config={serverConfig}
              setConfig={setServerConfig}
              onDirty={markDirty}
            />
            <RconSection
              config={serverConfig}
              setConfig={setServerConfig}
              onDirty={markDirty}
            />
            <GameSection
              config={serverConfig}
              setConfig={setServerConfig}
              onDirty={markDirty}
              knownScenarios={knownScenarios()}
            />
            <ModsSection
              config={serverConfig}
              setConfig={setServerConfig}
              onDirty={markDirty}
              canUseWorkshop={canEditCampaignGuide()}
              onDiscoverScenarios={(modId, modName, scenarios) =>
                setKnownScenarios((prev) =>
                  mergeKnownScenarios(prev, { modId, modName, scenarios }),
                )
              }
            />
            <OperatingSection
              config={serverConfig}
              setConfig={setServerConfig}
              onDirty={markDirty}
            />
          </main>

          <JsonPane
            data={serverConfig}
            focusedPath={focusedPath}
            hiddenPasswordPaths={hiddenPasswordPaths}
          />
        </div>
      </FieldContext>
    </div>
  )
}

/* ===========================================================
 * Table of contents (scroll-spy)
 * =========================================================== */
/**
 * Maps a validation-error key (dotted path like `game.scenarioId`) to the
 * section it belongs to, so the TOC can show a red dot next to sections
 * that currently have invalid fields.
 */
function sectionForErrorKey(key: string): Section | null {
  if (key.startsWith('meta.')) return 'general'
  if (key.startsWith('rcon.')) return 'rcon'
  if (key.startsWith('operating.')) return 'operating'
  if (key.startsWith('a2s.') || key === 'bindPort' || key === 'publicPort') {
    return 'network'
  }
  if (key.startsWith('game.mods')) return 'mods'
  if (key.startsWith('game.')) return 'game'
  return null
}

function TableOfContents(props: {
  active: Section
  onJump: (id: Section) => void
  errors: Record<string, string>
  completeness: Record<Section, boolean>
}) {
  const errorCounts = () => {
    const counts: Partial<Record<Section, number>> = {}
    for (const key of Object.keys(props.errors)) {
      const section = sectionForErrorKey(key)
      if (section) counts[section] = (counts[section] ?? 0) + 1
    }
    return counts
  }

  return (
    <nav class="lg:sticky lg:top-24 lg:self-start">
      <p class="tac-label text-steel-400 mb-3 hidden lg:block">On this page</p>
      <ul class="flex gap-1 overflow-x-auto lg:flex-col lg:gap-0.5">
        <For each={NAV_ITEMS}>
          {(item, index) => {
            const isActive = () => props.active === item.id
            const errCount = () => errorCounts()[item.id] ?? 0
            const isComplete = () =>
              errCount() === 0 && props.completeness[item.id]
            return (
              <li>
                <button
                  type="button"
                  onClick={() => props.onJump(item.id)}
                  class={`flex w-full items-center gap-2.5 rounded-none border-l-2 px-3 py-2 text-left text-sm whitespace-nowrap transition-colors ${
                    isActive()
                      ? 'bg-steel-100 text-ink-900 border-l-olive-600'
                      : 'text-steel-500 hover:bg-steel-100 hover:text-ink-900 border-l-transparent'
                  }`}
                >
                  <span
                    class={`shrink-0 font-mono text-[11px] ${
                      isActive() ? 'text-olive-600' : 'text-steel-400'
                    }`}
                  >
                    {String(index() + 1).padStart(2, '0')}
                  </span>
                  <Icon
                    path={item.icon}
                    class={`h-4 w-4 shrink-0 ${
                      isActive() ? 'text-ink-900' : 'text-steel-400'
                    }`}
                  />
                  <span class="flex-1 font-medium">{item.label}</span>
                  <Show when={errCount() > 0}>
                    <span
                      title={`${errCount()} ${errCount() === 1 ? 'error' : 'errors'} in this section`}
                      aria-label={`${errCount()} ${errCount() === 1 ? 'error' : 'errors'}`}
                      class="inline-flex h-5 min-w-5 shrink-0 items-center justify-center gap-1 rounded-none border border-red-300 px-1.5 font-mono text-[10px] font-semibold text-red-700"
                    >
                      <Icon
                        path={exclamationCircle}
                        class="h-3 w-3"
                      />
                      {errCount()}
                    </span>
                  </Show>
                  <Show when={errCount() === 0 && isComplete()}>
                    <span
                      title="All required fields filled and valid"
                      aria-label="Section complete"
                      class="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-none bg-olive-600 text-white"
                    >
                      <Icon
                        path={check}
                        class="h-3 w-3"
                      />
                    </span>
                  </Show>
                </button>
              </li>
            )
          }}
        </For>
      </ul>
    </nav>
  )
}

/* ===========================================================
 * Sections
 * =========================================================== */
function GeneralSection(props: {
  meta: MetaState
  setMeta: StoreSetter<MetaState>
  setDirty: Setter<boolean>
}) {
  function update<K extends keyof MetaState>(key: K, value: MetaState[K]) {
    props.setMeta((draft) => {
      draft[key] = value
    })
    props.setDirty(true)
  }

  return (
    <FormSection
      id="general"
      title="General"
      description="How this config shows up in your library. These fields don't ship in serverconfig.json."
    >
      <FormField
        label="Config name"
        docKey="meta.name"
        required
        hint="What you'll see in your library. Use whatever name helps you remember the campaign."
      >
        <TextInput
          value={props.meta.name}
          onInput={(v) => update('name', v)}
        />
      </FormField>

      <FormField
        label="Description"
        hint="Notes for your future self, mod intent, ruleset, who runs it."
      >
        <textarea
          rows={3}
          value={props.meta.description}
          onInput={(e) => update('description', e.currentTarget.value)}
          class={inputClass + ' resize-y'}
        />
      </FormField>

      <FormField
        label="Status"
        hint="Live configs are ready to deploy. Drafts are work-in-progress. Archived ones are read-only."
      >
        <div class="border-steel-300 bg-steel-50 inline-flex rounded-none border p-0.5">
          <For each={['live', 'draft', 'archived'] as const}>
            {(status) => {
              const isActive = () => props.meta.status === status
              return (
                <button
                  type="button"
                  onClick={() => update('status', status)}
                  class={`rounded-none px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
                    isActive()
                      ? 'text-ink-900 bg-white shadow-sm'
                      : 'text-steel-600 hover:text-ink-900'
                  }`}
                >
                  {status}
                </button>
              )
            }}
          </For>
        </div>
      </FormField>
    </FormSection>
  )
}

function NetworkSection(props: {
  config: ServerConfigData
  setConfig: StoreSetter<ServerConfigData>
  onDirty: () => void
}) {
  function update<K extends keyof ServerConfigData>(
    key: K,
    value: ServerConfigData[K],
  ) {
    props.setConfig((draft) => {
      draft[key] = value
    })
    props.onDirty()
  }

  function updateA2s<K extends keyof ServerConfigData['a2s']>(
    key: K,
    value: ServerConfigData['a2s'][K],
  ) {
    props.setConfig((draft) => {
      draft.a2s[key] = value
    })
    props.onDirty()
  }

  return (
    <FormSection
      id="network"
      title="Network"
      description="Bind and public addresses, ports, and the A2S query endpoint."
    >
      <FormField
        label="Bind address"
        docKey="bindAddress"
        hint='Leave empty to accept any interface ("0.0.0.0").'
      >
        <TextInput
          value={props.config.bindAddress}
          placeholder="0.0.0.0"
          onInput={(v) => update('bindAddress', v)}
        />
      </FormField>
      <FormField
        label="Bind port"
        docKey="bindPort"
        required
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={props.config.bindPort}
            min={1}
            max={65535}
            onInput={(v) => update('bindPort', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Public address"
        docKey="publicAddress"
        hint='Leave empty for auto-detect, or use "local" for local NIC.'
      >
        <TextInput
          value={props.config.publicAddress}
          onInput={(v) => update('publicAddress', v)}
        />
      </FormField>
      <FormField
        label="Public port"
        docKey="publicPort"
        required
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={props.config.publicPort}
            min={1}
            max={65535}
            onInput={(v) => update('publicPort', v)}
          />
        </div>
      </FormField>

      <Divider label="A2S (Steam Query)" />

      <FormField
        label="A2S address"
        docKey="a2s.address"
        required
      >
        <TextInput
          value={props.config.a2s.address}
          onInput={(v) => updateA2s('address', v)}
        />
      </FormField>
      <FormField
        label="A2S port"
        docKey="a2s.port"
        required
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={props.config.a2s.port}
            min={1}
            max={65535}
            onInput={(v) => updateA2s('port', v)}
          />
        </div>
      </FormField>
    </FormSection>
  )
}

function RconSection(props: {
  config: ServerConfigData
  setConfig: StoreSetter<ServerConfigData>
  onDirty: () => void
}) {
  function updateRcon<K extends keyof ServerConfigData['rcon']>(
    key: K,
    value: ServerConfigData['rcon'][K],
  ) {
    props.setConfig((draft) => {
      draft.rcon[key] = value
    })
    props.onDirty()
  }

  return (
    <FormSection
      id="rcon"
      title="RCON"
      description="Remote-console endpoint, permission level, and command allow/block lists."
    >
      <FormField
        label="Bind address"
        docKey="rcon.address"
        required
      >
        <TextInput
          value={props.config.rcon.address}
          onInput={(v) => updateRcon('address', v)}
        />
      </FormField>
      <FormField
        label="Port"
        docKey="rcon.port"
        required
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={props.config.rcon.port}
            min={1}
            max={65535}
            onInput={(v) => updateRcon('port', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Password"
        docKey="rcon.password"
        hint="No spaces, 3+ characters."
      >
        <TextInput
          type="password"
          peekPath="rcon.password"
          value={props.config.rcon.password}
          onInput={(v) => updateRcon('password', v)}
        />
      </FormField>
      <FormField
        label="Permission"
        docKey="rcon.permission"
      >
        <Select<'monitor' | 'admin'>
          value={props.config.rcon.permission}
          options={[
            { value: 'monitor', label: 'Monitor (read-only commands)' },
            { value: 'admin', label: 'Admin (any command)' },
          ]}
          onChange={(v) => updateRcon('permission', v)}
        />
      </FormField>
      <FormField
        label="Blacklist"
        docKey="rcon.blacklist"
        hint="One command per line. Listed commands are blocked."
      >
        <TextAreaInput
          value={props.config.rcon.blacklist.join('\n')}
          onInput={(v) =>
            updateRcon(
              'blacklist',
              v.split('\n').filter((line) => line !== ''),
            )
          }
          mono
          placeholder="shutdown&#10;kick"
        />
      </FormField>
      <FormField
        label="Whitelist"
        docKey="rcon.whitelist"
        hint="One command per line. If set, only these commands are allowed."
      >
        <TextAreaInput
          value={props.config.rcon.whitelist.join('\n')}
          onInput={(v) =>
            updateRcon(
              'whitelist',
              v.split('\n').filter((line) => line !== ''),
            )
          }
          mono
          placeholder="say&#10;players"
        />
      </FormField>
    </FormSection>
  )
}

function GameSection(props: {
  config: ServerConfigData
  setConfig: StoreSetter<ServerConfigData>
  onDirty: () => void
  knownScenarios: KnownScenario[]
}) {
  function updateGame<K extends keyof ServerConfigData['game']>(
    key: K,
    value: ServerConfigData['game'][K],
  ) {
    props.setConfig((draft) => {
      draft.game[key] = value
      // Per the wiki, supportedPlatforms is derived from crossPlatform:
      //   crossPlatform=true  → all platforms
      //   crossPlatform=false → PC only
      // Write both in one draft so readers never see a mismatched pair.
      if (key === 'crossPlatform') {
        draft.game.supportedPlatforms = supportedPlatformsFor(value as boolean)
      }
    })
    props.onDirty()
  }

  function updateGP<K extends keyof ServerConfigData['game']['gameProperties']>(
    key: K,
    value: ServerConfigData['game']['gameProperties'][K],
  ) {
    props.setConfig((draft) => {
      draft.game.gameProperties[key] = value
    })
    props.onDirty()
  }

  const gp = () => props.config.game.gameProperties

  return (
    <FormSection
      id="game"
      title="Game"
      description="In-game server name, scenario, passwords, and engine-level toggles."
    >
      <FormField
        label="Server name"
        docKey="game.name"
        hint="What players see in the server browser. 0–100 chars."
      >
        <TextInput
          value={props.config.game.name}
          onInput={(v) => updateGame('name', v)}
        />
      </FormField>
      <FormField
        label="Join password"
        docKey="game.password"
        hint="Leave empty for an open server."
      >
        <TextInput
          type="password"
          peekPath="game.password"
          value={props.config.game.password}
          onInput={(v) => updateGame('password', v)}
        />
      </FormField>
      <FormField
        label="Admin password"
        docKey="game.passwordAdmin"
        hint="No spaces. Used with #login in chat."
      >
        <TextInput
          type="password"
          peekPath="game.passwordAdmin"
          value={props.config.game.passwordAdmin}
          onInput={(v) => updateGame('passwordAdmin', v)}
        />
      </FormField>
      <FormField
        label="Admins"
        docKey="game.admins"
        hint="One IdentityId or SteamId per line. Max 20."
      >
        <TextAreaInput
          value={props.config.game.admins.join('\n')}
          onInput={(v) =>
            updateGame(
              'admins',
              v.split('\n').filter((line) => line !== ''),
            )
          }
          mono
          placeholder="76561198200329058"
        />
      </FormField>
      <Divider label="Scenario & players" />

      <FormField
        label="Scenario"
        docKey="game.scenarioId"
        required
        hint="Pick an official scenario, one from your mods, or paste a custom .conf path."
      >
        <ScenarioPicker
          value={props.config.game.scenarioId}
          onChange={(v) => updateGame('scenarioId', v)}
          knownScenarios={props.knownScenarios}
        />
      </FormField>
      <FormField
        label="Max players"
        docKey="game.maxPlayers"
        required
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={props.config.game.maxPlayers}
            min={1}
            max={128}
            onInput={(v) => updateGame('maxPlayers', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Crossplay"
        docKey="game.crossPlatform"
      >
        <Toggle
          value={props.config.game.crossPlatform}
          onChange={(v) => updateGame('crossPlatform', v)}
          onLabel="PC + Console"
          offLabel="PC only"
        />
      </FormField>
      <FormField
        label="Supported platforms"
        docKey="game.supportedPlatforms"
        hint="Derived from Crossplay above. Not directly editable per Bohemia's guidance."
      >
        <TextInput
          disabled
          value={props.config.game.supportedPlatforms.join(', ')}
          onInput={() => {
            /* derived */
          }}
        />
      </FormField>
      <FormField
        label="Visible in server browser"
        docKey="game.visible"
      >
        <Toggle
          value={props.config.game.visible}
          onChange={(v) => updateGame('visible', v)}
        />
      </FormField>

      <Divider label="Game properties" />

      <FormField
        label="Max view distance (m)"
        docKey="game.gameProperties.serverMaxViewDistance"
      >
        <div class="max-w-[12rem]">
          <NumberInput
            value={gp().serverMaxViewDistance}
            min={500}
            max={10000}
            onInput={(v) => updateGP('serverMaxViewDistance', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Min grass distance (m)"
        docKey="game.gameProperties.serverMinGrassDistance"
        hint="0 = no forced distance. Otherwise 50–150."
      >
        <div class="max-w-[12rem]">
          <NumberInput
            value={gp().serverMinGrassDistance}
            min={0}
            max={150}
            onInput={(v) => updateGP('serverMinGrassDistance', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Network view distance (m)"
        docKey="game.gameProperties.networkViewDistance"
      >
        <div class="max-w-[12rem]">
          <NumberInput
            value={gp().networkViewDistance}
            min={500}
            max={5000}
            onInput={(v) => updateGP('networkViewDistance', v)}
          />
        </div>
      </FormField>
      <FormField
        label="Third person"
        docKey="game.gameProperties.disableThirdPerson"
      >
        <Toggle
          value={!gp().disableThirdPerson}
          onChange={(v) => updateGP('disableThirdPerson', !v)}
          onLabel="Enabled"
          offLabel="Disabled"
        />
      </FormField>
      <FormField
        label="Fast validation"
        docKey="game.gameProperties.fastValidation"
        hint="Always keep ON for public servers."
      >
        <Toggle
          value={gp().fastValidation}
          onChange={(v) => updateGP('fastValidation', v)}
        />
      </FormField>
      <FormField
        label="BattlEye"
        docKey="game.gameProperties.battlEye"
      >
        <Toggle
          value={gp().battlEye}
          onChange={(v) => updateGP('battlEye', v)}
        />
      </FormField>
      <FormField
        label="VON UI"
        docKey="game.gameProperties.VONDisableUI"
      >
        <Toggle
          value={!gp().VONDisableUI}
          onChange={(v) => updateGP('VONDisableUI', !v)}
          onLabel="Enabled"
          offLabel="Disabled"
        />
      </FormField>
      <FormField
        label="VON direct speech UI"
        docKey="game.gameProperties.VONDisableDirectSpeechUI"
      >
        <Toggle
          value={!gp().VONDisableDirectSpeechUI}
          onChange={(v) => updateGP('VONDisableDirectSpeechUI', !v)}
          onLabel="Enabled"
          offLabel="Disabled"
        />
      </FormField>
      <FormField
        label="Mission header"
        docKey="game.gameProperties.missionHeader"
        hint="Read-only here, scenario-specific keys. Edit via raw JSON for now."
      >
        <pre class="border-steel-200 bg-steel-50 text-steel-700 overflow-auto rounded-none border px-4 py-2.5 font-mono text-xs">
          {Object.keys(gp().missionHeader).length === 0
            ? '{}'
            : JSON.stringify(gp().missionHeader, null, 2)}
        </pre>
      </FormField>
    </FormSection>
  )
}

function ModsSection(props: {
  config: ServerConfigData
  setConfig: StoreSetter<ServerConfigData>
  onDirty: () => void
  canUseWorkshop: boolean
  onDiscoverScenarios: (
    modId: string,
    modName: string,
    scenarios: KnownScenario['scenarios'],
  ) => void
}) {
  const mods = () => props.config.game.mods
  const isModInConfig = (modId: string) =>
    mods().some((m) => m.modId.toUpperCase() === modId.toUpperCase())

  // Filter for large mod lists (100+ mods on copied servers is common).
  // Returns the store's own row proxies (not wrappers) so <For> keeps DOM
  // rows keyed by the same references and inputs don't lose focus mid-edit.
  const [modFilter, setModFilter] = createSignal('')
  const visibleMods = () => {
    const q = modFilter().trim().toLowerCase()
    if (!q) return mods()
    return mods().filter(
      (m) =>
        m.name.toLowerCase().includes(q) || m.modId.toLowerCase().includes(q),
    )
  }
  // Edits/removes must target the mod's index in the FULL list, which
  // differs from its row position while a filter is active.
  const originalIndex = (mod: ServerConfigData['game']['mods'][number]) =>
    mods().indexOf(mod)

  // Row-level validation feedback (validate() flags empty names and
  // malformed mod IDs; saving is blocked while any exist).
  const ctx = useFieldContext()
  const modError = (
    mod: ServerConfigData['game']['mods'][number],
    field: 'name' | 'modId',
  ) => ctx?.errors()[`game.mods.${originalIndex(mod)}.${field}`]
  const invalidModRows = () => {
    const rows = new Set<string>()
    for (const key of Object.keys(ctx?.errors() ?? {})) {
      const m = key.match(/^game\.mods\.(\d+)\./)
      if (m?.[1]) rows.add(m[1])
    }
    return rows.size
  }

  // Drag-and-drop reordering. Only while unfiltered — dropping between
  // rows of a filtered subset has no unambiguous position in the full
  // list. Rows aren't draggable by default (they're full of text inputs);
  // pressing the grip handle arms the row for one drag.
  const [armedRow, setArmedRow] = createSignal<number | null>(null)
  const [dragRow, setDragRow] = createSignal<number | null>(null)
  const [dropRow, setDropRow] = createSignal<number | null>(null)
  const canReorder = () => modFilter().trim() === ''

  // Browsers don't reliably auto-scroll an inner overflow container during
  // an HTML5 drag (only the window), so long lists were impossible to
  // reorder across the fold. While a drag is live, a rAF loop scrolls the
  // table container whenever the pointer hovers near its top/bottom edge,
  // with speed ramping up the closer it gets (plain vars, not signals — this
  // runs per frame and must not touch the reactive graph).
  let modScrollEl: HTMLDivElement | undefined
  let dragPointerY = 0
  let autoScrollRaf: number | null = null
  const AUTOSCROLL_ZONE_PX = 56
  const AUTOSCROLL_MAX_STEP_PX = 14

  function autoScrollStep() {
    const el = modScrollEl
    if (el) {
      const rect = el.getBoundingClientRect()
      const step = (edgeDistance: number) =>
        Math.round(
          ((AUTOSCROLL_ZONE_PX - Math.max(edgeDistance, 0)) /
            AUTOSCROLL_ZONE_PX) *
            AUTOSCROLL_MAX_STEP_PX,
        )
      const fromTop = dragPointerY - rect.top
      const fromBottom = rect.bottom - dragPointerY
      if (fromTop < AUTOSCROLL_ZONE_PX) {
        el.scrollTop -= step(fromTop)
      } else if (fromBottom < AUTOSCROLL_ZONE_PX) {
        el.scrollTop += step(fromBottom)
      }
    }
    autoScrollRaf = requestAnimationFrame(autoScrollStep)
  }

  function startAutoScroll() {
    if (autoScrollRaf === null) {
      autoScrollRaf = requestAnimationFrame(autoScrollStep)
    }
  }

  function stopAutoScroll() {
    if (autoScrollRaf !== null) {
      cancelAnimationFrame(autoScrollRaf)
      autoScrollRaf = null
    }
  }

  onCleanup(stopAutoScroll)

  function endDrag() {
    stopAutoScroll()
    setArmedRow(null)
    setDragRow(null)
    setDropRow(null)
  }

  function moveMod(from: number, to: number) {
    if (from === to) return
    const next = [...mods()]
    const [moved] = next.splice(from, 1)
    if (!moved) return
    next.splice(to, 0, moved)
    props.setConfig((draft) => {
      draft.game.mods = next
    })
    props.onDirty()
  }

  function addMod(mod: { id: string; name: string; latestVersion: string }) {
    if (isModInConfig(mod.id)) return
    // Intentionally omit `version` so Reforger auto-pins to latest.
    props.setConfig((draft) => {
      draft.game.mods.push({ modId: mod.id, name: mod.name })
    })
    props.onDirty()
  }

  function removeMod(index: number) {
    props.setConfig((draft) => {
      draft.game.mods.splice(index, 1)
    })
    props.onDirty()
  }

  function updateMod(
    index: number,
    key: 'modId' | 'name' | 'version',
    value: string,
  ) {
    props.setConfig((draft) => {
      const mod = draft.game.mods[index]
      if (!mod) return
      if (key === 'version') {
        // Empty string → undefined so JSON.stringify drops the key. Reforger
        // treats a missing version field as "use latest"; an empty string
        // would NOT trigger that (per the wiki).
        if (value === '') delete mod.version
        else mod.version = value
      } else {
        mod[key] = value
      }
    })
    props.onDirty()
  }

  const pinnedCount = () =>
    mods().filter((m) => m.version !== undefined && m.version !== '').length

  function clearAllVersionPins() {
    // Unset per-row (not a rebuilt array) so <For> keeps the same row
    // proxies and the table doesn't re-render. undefined deletes the key,
    // which is what makes Reforger load the latest version.
    props.setConfig((draft) => {
      for (const mod of draft.game.mods) {
        delete mod.version
      }
    })
    props.onDirty()
  }

  function addEmpty() {
    // A fresh row is blank, so it would never survive an active filter —
    // clear it so the user can see what they just added.
    setModFilter('')
    props.setConfig((draft) => {
      draft.game.mods.push({ modId: '', name: '' })
    })
    props.onDirty()
  }

  function useScenario(
    scenario: { gameId: string },
    mod: { id: string; name: string; latestVersion: string },
  ) {
    if (!isModInConfig(mod.id)) addMod(mod)
    props.setConfig((draft) => {
      draft.game.scenarioId = scenario.gameId
    })
    props.onDirty()
    const el = document.getElementById('section-game')
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <FormSection
      id="mods"
      title="Mods"
      description={`${mods().length} mods will load with this server. Leave version blank to auto-pin to latest.`}
    >
      <WorkshopLookup
        canLookup={props.canUseWorkshop}
        canSearch={props.canUseWorkshop}
        isModInConfig={isModInConfig}
        onAddMod={(m) => addMod(m)}
        onUseScenario={(s, m) => useScenario(s, m)}
        onLookupResult={(m) =>
          props.onDiscoverScenarios(
            m.id,
            m.name,
            m.scenarios.map((s) => ({
              name: s.name,
              gameId: s.gameId,
              gameMode: s.gameMode,
            })),
          )
        }
      />

      <Show
        when={mods().length > 0}
        fallback={
          <p class="text-steel-500 text-sm">
            No mods on this config yet. Add one above or click "Add mod
            manually" below.
          </p>
        }
      >
        <Show when={mods().length > 5}>
          <div class="relative">
            <Icon
              path={magnifyingGlass}
              class="text-steel-400 pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2"
            />
            <input
              type="text"
              value={modFilter()}
              placeholder={`Filter ${mods().length} mods by name or ID…`}
              onInput={(e) => setModFilter(e.currentTarget.value)}
              class="border-steel-300 text-ink-900 placeholder-steel-400 focus:border-ink-900 w-full rounded-none border bg-white py-2 pr-9 pl-9 text-sm focus:outline-none"
            />
            <Show when={modFilter() !== ''}>
              <button
                type="button"
                onClick={() => setModFilter('')}
                title="Clear filter"
                aria-label="Clear filter"
                class="text-steel-400 hover:text-steel-700 absolute top-1/2 right-2 -translate-y-1/2 rounded-none p-1"
              >
                <Icon
                  path={xMark}
                  class="h-4 w-4"
                />
              </button>
            </Show>
          </div>
        </Show>

        <Show
          when={visibleMods().length > 0}
          fallback={
            <p class="text-steel-500 text-sm">
              No mods match "{modFilter().trim()}".
            </p>
          }
        >
          {/* Capped height with internal scroll — 130-mod configs made the
              section (and the page) enormous. Header stays pinned. The
              dragover listener feeds the pointer position to the drag
              auto-scroll loop (it bubbles up from the rows). */}
          <div
            ref={modScrollEl}
            onDragOver={(e) => {
              dragPointerY = e.clientY
            }}
            class="border-steel-200 max-h-96 overflow-y-auto rounded-none border"
          >
            <table class="w-full text-sm">
              <thead class="tac-label bg-steel-50 text-steel-500 sticky top-0 z-10">
                <tr>
                  <th class="w-8 px-2 py-2"></th>
                  <th class="px-4 py-2 text-left font-normal">Name</th>
                  <th class="px-4 py-2 text-left font-normal">ID</th>
                  <th class="px-4 py-2 text-left font-normal">Version</th>
                  <th class="px-4 py-2"></th>
                </tr>
              </thead>
              <tbody class="divide-steel-200 divide-y">
                <For each={visibleMods()}>
                  {(mod) => (
                    <tr
                      draggable={
                        canReorder() && armedRow() === originalIndex(mod)
                          ? 'true'
                          : 'false'
                      }
                      class={[
                        'hover:bg-steel-50',
                        {
                          'opacity-50': dragRow() === originalIndex(mod),
                          'border-t-2 border-t-olive-600':
                            dropRow() === originalIndex(mod) &&
                            dragRow() !== null &&
                            dragRow()! > originalIndex(mod),
                          'border-b-2 border-b-olive-600':
                            dropRow() === originalIndex(mod) &&
                            dragRow() !== null &&
                            dragRow()! < originalIndex(mod),
                        },
                      ]}
                      onDragStart={(e) => {
                        setDragRow(originalIndex(mod))
                        dragPointerY = e.clientY
                        startAutoScroll()
                        if (e.dataTransfer)
                          e.dataTransfer.effectAllowed = 'move'
                      }}
                      onDragEnd={endDrag}
                      onDragOver={(e) => {
                        if (dragRow() === null) return
                        e.preventDefault()
                        if (e.dataTransfer) e.dataTransfer.dropEffect = 'move'
                        setDropRow(originalIndex(mod))
                      }}
                      onDrop={(e) => {
                        e.preventDefault()
                        const from = dragRow()
                        if (from !== null) moveMod(from, originalIndex(mod))
                        endDrag()
                      }}
                    >
                      <td class="px-2 py-2">
                        <span
                          onPointerDown={() =>
                            canReorder() && setArmedRow(originalIndex(mod))
                          }
                          onPointerUp={() => {
                            if (dragRow() === null) setArmedRow(null)
                          }}
                          title={
                            canReorder()
                              ? 'Drag to reorder'
                              : 'Clear the filter to reorder'
                          }
                          class={`inline-flex h-7 w-6 items-center justify-center ${
                            canReorder()
                              ? 'text-steel-400 hover:text-steel-700 cursor-grab'
                              : 'text-steel-300 cursor-not-allowed'
                          }`}
                        >
                          <Icon
                            path={bars_3}
                            class="h-4 w-4"
                          />
                        </span>
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="text"
                          value={mod.name}
                          placeholder="Mod name"
                          title={modError(mod, 'name')}
                          aria-invalid={
                            modError(mod, 'name') ? 'true' : undefined
                          }
                          onInput={(e) =>
                            updateMod(
                              originalIndex(mod),
                              'name',
                              e.currentTarget.value,
                            )
                          }
                          class={`text-ink-900 w-full rounded-none border bg-white px-2 py-1.5 text-sm focus:outline-none ${
                            modError(mod, 'name')
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-steel-300 focus:border-ink-900'
                          }`}
                        />
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="text"
                          value={mod.modId}
                          placeholder="16-char hex"
                          title={modError(mod, 'modId')}
                          aria-invalid={
                            modError(mod, 'modId') ? 'true' : undefined
                          }
                          onInput={(e) =>
                            updateMod(
                              originalIndex(mod),
                              'modId',
                              e.currentTarget.value.toUpperCase(),
                            )
                          }
                          class={`text-ink-900 w-full rounded-none border bg-white px-2 py-1.5 font-mono text-xs uppercase focus:outline-none ${
                            modError(mod, 'modId')
                              ? 'border-red-400 focus:border-red-600'
                              : 'border-steel-300 focus:border-ink-900'
                          }`}
                        />
                      </td>
                      <td class="px-3 py-2">
                        <input
                          type="text"
                          value={mod.version ?? ''}
                          placeholder="latest"
                          title="Leave blank to auto-pin to latest"
                          onInput={(e) =>
                            updateMod(
                              originalIndex(mod),
                              'version',
                              e.currentTarget.value,
                            )
                          }
                          class="border-steel-300 text-ink-900 focus:border-ink-900 w-full rounded-none border bg-white px-2 py-1.5 font-mono text-xs focus:outline-none"
                        />
                      </td>
                      <td class="px-3 py-2 text-right">
                        <Show when={/^[0-9A-F]{16}$/i.test(mod.modId)}>
                          <a
                            href={`https://reforger.armaplatform.com/workshop/${mod.modId.toUpperCase()}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="Open in Reforger Workshop"
                            aria-label="Open in Reforger Workshop"
                            class="text-steel-400 hover:bg-steel-100 hover:text-ink-900 inline-flex h-7 w-7 items-center justify-center rounded-none"
                          >
                            <Icon
                              path={arrowTopRightOnSquare}
                              class="h-4 w-4"
                            />
                          </a>
                        </Show>
                        <button
                          type="button"
                          onClick={() => removeMod(originalIndex(mod))}
                          title="Remove mod"
                          aria-label="Remove mod"
                          class="text-steel-400 inline-flex h-7 w-7 items-center justify-center rounded-none hover:bg-red-50 hover:text-red-700"
                        >
                          <Icon
                            path={xMark}
                            class="h-4 w-4"
                          />
                        </button>
                      </td>
                    </tr>
                  )}
                </For>
              </tbody>
            </table>
          </div>
          <Show when={modFilter().trim() !== ''}>
            <p class="text-steel-500 text-xs">
              Showing {visibleMods().length} of {mods().length} mods.
            </p>
          </Show>
        </Show>
        <Show when={invalidModRows() > 0}>
          <p class="text-xs text-red-700">
            {invalidModRows()}{' '}
            {invalidModRows() === 1 ? 'mod needs' : 'mods need'} attention:
            every mod needs a name and a 16-character hex ID (e.g.
            5965550F24A0C152). Invalid rows are outlined in red.
          </p>
        </Show>
      </Show>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={addEmpty}
          class="border-steel-300 text-steel-700 hover:bg-steel-100 inline-flex items-center gap-1.5 rounded-none border bg-white px-3 py-1.5 text-xs font-medium"
        >
          <Icon
            path={plus}
            class="h-3.5 w-3.5"
          />
          Add mod manually
        </button>
        <Show when={pinnedCount() > 0}>
          <button
            type="button"
            onClick={clearAllVersionPins}
            title="Remove the version pin from every mod so they all load the latest version"
            class="border-steel-300 text-steel-700 hover:bg-steel-100 inline-flex items-center gap-1.5 rounded-none border bg-white px-3 py-1.5 text-xs font-medium"
          >
            <Icon
              path={xMark}
              class="h-3.5 w-3.5"
            />
            Clear all version pins ({pinnedCount()})
          </button>
        </Show>
      </div>
    </FormSection>
  )
}

function OperatingSection(props: {
  config: ServerConfigData
  setConfig: StoreSetter<ServerConfigData>
  onDirty: () => void
}) {
  function updateOp<K extends keyof ServerConfigData['operating']>(
    key: K,
    value: ServerConfigData['operating'][K],
  ) {
    props.setConfig((draft) => {
      draft.operating[key] = value
    })
    props.onDirty()
  }
  const op = () => props.config.operating

  return (
    <FormSection
      id="operating"
      title="Operating"
      description="Server runtime behavior, lobbies, saves, AI limits."
    >
      <FormField
        label="Disable AI"
        docKey="operating.disableAI"
        hint="Turn on to skip AI initialization entirely."
      >
        <Toggle
          value={op().disableAI}
          onChange={(v) => updateOp('disableAI', v)}
        />
      </FormField>
      <FormField
        label="Player save interval (s)"
        docKey="operating.playerSaveTime"
      >
        <div class="max-w-[10rem]">
          <NumberInput
            value={op().playerSaveTime}
            min={0}
            onInput={(v) => updateOp('playerSaveTime', v)}
          />
        </div>
      </FormField>

      <Disclosure label="Advanced">
        <FormField
          label="Lobby sync"
          docKey="operating.lobbyPlayerSynchronise"
        >
          <Toggle
            value={op().lobbyPlayerSynchronise}
            onChange={(v) => updateOp('lobbyPlayerSynchronise', v)}
          />
        </FormField>
        <FormField
          label="AI limit"
          docKey="operating.aiLimit"
          hint="Negative = no limit. Overridden by the -aiLimit startup parameter."
        >
          <div class="max-w-[10rem]">
            <NumberInput
              value={op().aiLimit}
              onInput={(v) => updateOp('aiLimit', v)}
            />
          </div>
        </FormField>
        <FormField
          label="Slot reservation timeout (s)"
          docKey="operating.slotReservationTimeout"
        >
          <div class="max-w-[10rem]">
            <NumberInput
              value={op().slotReservationTimeout}
              min={5}
              max={300}
              onInput={(v) => updateOp('slotReservationTimeout', v)}
            />
          </div>
        </FormField>
      </Disclosure>
    </FormSection>
  )
}

/* ===========================================================
 * Live JSON pane
 * =========================================================== */
function JsonPane(props: {
  data: ServerConfigData
  focusedPath: Accessor<string | undefined>
  hiddenPasswordPaths: Accessor<Set<string>>
}) {
  // The real serverconfig.json, exactly as stored. This is what the Copy
  // button writes to the clipboard — masking is a display-only guard, the
  // pasted file must always be runnable.
  const realJson = createMemo(() => JSON.stringify(props.data, null, 2))

  // Deep-clone via JSON before mutating so we never leak "****" back into
  // the editor store, the form state and the eventual save payload must
  // keep the real password values. JSON-clone (not structuredClone) is
  // intentional: structuredClone can't handle Solid's reactive proxies and
  // throws "could not be cloned"; JSON.stringify goes through the proxies'
  // getters and produces a plain object.
  const displayJson = createMemo(() => {
    const hidden = props.hiddenPasswordPaths()
    const clone = JSON.parse(realJson()) as ServerConfigData
    if (hidden.has('game.password') && clone.game) clone.game.password = '****'
    if (hidden.has('game.passwordAdmin') && clone.game)
      clone.game.passwordAdmin = '****'
    if (hidden.has('rcon.password') && clone.rcon) clone.rcon.password = '****'
    return JSON.stringify(clone, null, 2)
  })
  const lines = createMemo(() => displayJson().split('\n'))
  const pathLineMap = createMemo(() => buildJsonPathMap(lines()))
  const highlighted = createMemo(() => highlightJsonLines(lines()))
  const [copied, setCopied] = createSignal(false)
  let preEl: HTMLPreElement | undefined

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(realJson())
      setCopied(true)
      setTimeout(() => setCopied(false), 1500)
    } catch (err) {
      console.error('Clipboard write failed', err)
    }
  }

  // Smooth-scroll to and briefly highlight the line for the focused field.
  createEffect(
    () => [props.focusedPath(), pathLineMap()] as const,
    ([path, lineMap]) => {
      if (!preEl) return
      // Clear any previous highlight
      for (const el of preEl.querySelectorAll('.jline-active')) {
        el.classList.remove('jline-active', 'bg-olive-500/25')
      }
      if (!path) return
      const line = lineMap.get(path)
      if (line === undefined) return
      const target = preEl.querySelector<HTMLElement>(`[data-jline="${line}"]`)
      if (!target) return
      target.classList.add('jline-active', 'bg-olive-500/25')
      // Scroll within the pre, not the page.
      const offsetTop = target.offsetTop - preEl.offsetTop
      const center =
        offsetTop - preEl.clientHeight / 2 + target.clientHeight / 2
      preEl.scrollTo({ top: Math.max(0, center), behavior: 'smooth' })
    },
  )

  return (
    <aside class="lg:sticky lg:top-24 lg:self-start">
      <div class="border-steel-800 bg-ink-950 overflow-hidden rounded-none border shadow-sm">
        <header class="border-steel-800 bg-ink-900 flex items-center justify-between border-b px-4 py-2.5">
          <div class="text-steel-400 flex items-center gap-2 text-xs">
            <span class="text-steel-500 font-mono">serverconfig.json</span>
            <span class="tac-label inline-flex items-center gap-1 border border-olive-700 px-2 py-0.5 text-olive-400">
              Live preview
            </span>
          </div>
          <button
            type="button"
            onClick={() => void handleCopy()}
            class={`inline-flex items-center gap-1.5 rounded-none border px-2.5 py-1 text-xs font-medium transition-colors ${
              copied()
                ? 'border-olive-600 bg-olive-600/15 text-olive-400'
                : 'border-steel-700 bg-steel-800 text-steel-300 hover:bg-steel-700 hover:text-white'
            }`}
          >
            <Icon
              path={copied() ? check : clipboard}
              class="h-3.5 w-3.5"
            />
            {copied() ? 'Copied' : 'Copy'}
          </button>
        </header>
        <pre
          ref={preEl}
          class="max-h-[calc(100vh-12rem)] overflow-auto px-4 py-3 text-xs leading-relaxed"
        >
          <code
            class="text-steel-300"
            // Safe: input is JSON.stringify output, escaped before highlighting.
            innerHTML={highlighted()}
          />
        </pre>
      </div>
    </aside>
  )
}

/**
 * Walk the JSON.stringify(value, null, 2) output line-by-line and record the
 * line index for every keyed property's full dotted path. Array indices are
 * not paths (we don't need them).
 */
function buildJsonPathMap(lines: string[]): Map<string, number> {
  const map = new Map<string, number>()
  const stack: string[] = []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    const trimmed = line.trim()
    const keyMatch = line.match(/^\s*"([^"\\]+)"\s*:/)
    if (keyMatch) {
      const key = keyMatch[1]
      const fullPath = stack.length ? `${stack.join('.')}.${key}` : key
      map.set(fullPath, i)
      if (trimmed.endsWith('{') || trimmed.endsWith('[')) {
        stack.push(key)
      }
    } else if (trimmed === '{' || trimmed === '[') {
      // Array item / unkeyed container, push a placeholder so close-pop balances.
      stack.push('')
    }
    if (
      trimmed === '}' ||
      trimmed === '},' ||
      trimmed === ']' ||
      trimmed === '],'
    ) {
      stack.pop()
    }
  }
  return map
}

function highlightJsonLines(lines: string[]): string {
  let html = ''
  for (let i = 0; i < lines.length; i++) {
    html += `<span class="block transition-colors duration-300" data-jline="${i}">${highlightJsonLine(lines[i])}</span>`
  }
  return html
}

function highlightJsonLine(line: string): string {
  // Escape HTML first so user-supplied strings can't inject markup.
  const escaped = line
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  return escaped.replace(
    /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|(-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?)/g,
    (
      match,
      str: string | undefined,
      colon: string | undefined,
      bool: string | undefined,
      num: string | undefined,
    ) => {
      if (str !== undefined) {
        if (colon) {
          return `<span class="text-sky-300">${str}</span>${colon}`
        }
        return `<span class="text-amber-200">${str}</span>`
      }
      if (bool !== undefined) {
        if (bool === 'null') {
          return `<span class="text-steel-500">${bool}</span>`
        }
        return `<span class="text-steel-300">${bool}</span>`
      }
      if (num !== undefined) {
        return `<span class="text-olive-300">${num}</span>`
      }
      return match
    },
  )
}

/* ===========================================================
 * Small building blocks
 * =========================================================== */
const inputClass =
  'w-full rounded-none border border-steel-300 bg-white px-4 py-2.5 text-sm text-ink-900 focus:border-ink-900 focus:outline-none'

function FormSection(props: {
  id: string
  title: string
  description?: string
  children: JSX.Element
}) {
  const ctx = useFieldContext()
  const isActive = () => ctx?.activeSection() === (props.id as Section)
  return (
    <section
      id={`section-${props.id}`}
      class={`scroll-mt-24 rounded-none border bg-white transition-colors ${
        isActive() ? 'border-steel-400' : 'border-steel-200'
      }`}
    >
      {/*
        Sticky sub-header. Intentionally z-10, sits above ordinary scrolling
        content but BELOW popovers/dropdowns/tooltips (z-30) and the outer
        page header (z-20). The parent <section> deliberately does NOT use
        overflow-hidden so popovers anchored inside the section body can
        escape the section's box.
      */}
      <header class="border-steel-200 sticky top-[64px] z-10 border-b bg-white/95 px-6 pt-5 pb-4 backdrop-blur supports-[backdrop-filter]:bg-white/80">
        <h2 class="text-ink-900 text-lg font-extrabold tracking-tight uppercase">
          {props.title}
        </h2>
        <Show when={props.description}>
          <p class="text-steel-500 mt-1 text-sm">{props.description}</p>
        </Show>
      </header>
      <div class="space-y-5 p-6">{props.children}</div>
    </section>
  )
}

function FormField(props: {
  label: string
  hint?: string
  docKey?: string
  required?: boolean
  children: JSX.Element
}) {
  const ctx = useFieldContext()
  const docText = () => (props.docKey ? FIELD_DOCS[props.docKey] : undefined)
  const error = () =>
    ctx && props.docKey ? ctx.errors()[props.docKey] : undefined

  return (
    <div
      class="grid gap-4 sm:grid-cols-3"
      onFocusIn={() => ctx?.setFocused(props.docKey)}
      onInput={() => ctx?.setFocused(props.docKey)}
    >
      <div class="sm:col-span-1">
        <div class="flex items-center gap-1.5">
          <label class="text-ink-900 block text-sm font-medium">
            {props.label}
            <Show when={props.required}>
              <span
                aria-hidden="true"
                title="Required field"
                class="ml-0.5 text-red-500"
              >
                *
              </span>
              <span class="sr-only"> (required)</span>
            </Show>
          </label>
          <Show when={docText()}>
            <InfoTooltip
              label={props.label}
              docKey={props.docKey!}
              text={docText()!}
            />
          </Show>
        </div>
        <Show when={props.hint}>
          <p class="text-steel-500 mt-1 text-xs">{props.hint}</p>
        </Show>
      </div>
      <div
        class={
          'sm:col-span-2 ' +
          (error()
            ? '[&_input]:border-red-400 [&_input]:focus:border-red-500 [&_select]:border-red-400 [&_textarea]:border-red-400'
            : '')
        }
      >
        {props.children}
        <Show when={error()}>
          <p class="mt-1.5 flex items-start gap-1 text-xs text-red-600">
            <span aria-hidden="true">⚠</span>
            <span>{error()}</span>
          </p>
        </Show>
      </div>
    </div>
  )
}

function InfoTooltip(props: { label: string; docKey: string; text: string }) {
  return (
    <span class="group relative inline-flex">
      <button
        type="button"
        aria-label={`What is ${props.label}?`}
        class="text-steel-400 hover:text-steel-700 focus:text-steel-700 inline-flex h-4 w-4 items-center justify-center rounded-none focus:outline-none"
      >
        <Icon
          path={informationCircle}
          class="h-4 w-4"
        />
      </button>
      <span
        role="tooltip"
        class="bg-ink-900 text-steel-100 pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 w-64 -translate-x-1/2 rounded-none px-3 py-2 text-xs leading-relaxed opacity-0 shadow-lg transition-opacity duration-150 group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100"
      >
        <span class="tac-label block text-olive-400">{props.docKey}</span>
        <span class="mt-1 block">{props.text}</span>
        <a
          href={REFORGER_DOCS_URL}
          target="_blank"
          rel="noopener noreferrer"
          class="mt-1.5 inline-block text-[10px] font-medium text-olive-400 hover:text-olive-300"
        >
          Bohemia wiki ↗
        </a>
        <span class="bg-ink-900 absolute top-full left-1/2 -mt-px h-2 w-2 -translate-x-1/2 rotate-45" />
      </span>
    </span>
  )
}

function TextInput(props: {
  value: string
  onInput: (value: string) => void
  mono?: boolean
  type?: 'text' | 'password'
  disabled?: boolean
  placeholder?: string
  // When set, the input shows an eye toggle on the right edge. Visibility of
  // both the input characters AND the live JSON pane value for this path is
  // driven by the field-context hidden-set keyed on this string.
  peekPath?: string
}) {
  const ctx = useFieldContext()
  const isPasswordField = () => props.type === 'password'
  const peekable = () => !!props.peekPath && isPasswordField() && !!ctx
  const hidden = () => (peekable() ? ctx!.isPeekHidden(props.peekPath!) : true)
  const effectiveType = () => {
    if (!isPasswordField()) return props.type ?? 'text'
    return peekable() && !hidden() ? 'text' : 'password'
  }

  const inputEl = (
    <input
      type={effectiveType()}
      value={props.value}
      placeholder={props.placeholder}
      disabled={props.disabled}
      onInput={(e) => props.onInput(e.currentTarget.value)}
      class={
        inputClass +
        (props.mono ? 'font-mono text-xs' : '') +
        (props.disabled
          ? 'bg-steel-50 text-steel-500 cursor-not-allowed'
          : '') +
        (peekable() ? 'pr-10' : '')
      }
    />
  )

  return (
    <Show
      when={peekable()}
      fallback={inputEl}
    >
      <div class="relative">
        {inputEl}
        <button
          type="button"
          onClick={() => ctx!.togglePeek(props.peekPath!)}
          title={hidden() ? 'Show password' : 'Hide password'}
          aria-label={hidden() ? 'Show password' : 'Hide password'}
          aria-pressed={!hidden() ? 'true' : 'false'}
          class="text-steel-400 hover:bg-steel-100 hover:text-steel-700 focus:text-steel-700 absolute top-1/2 right-2 inline-flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-none focus:outline-none"
        >
          <Icon
            path={hidden() ? eye : eyeSlash}
            class="h-4 w-4"
          />
        </button>
      </div>
    </Show>
  )
}

function NumberInput(props: {
  value: number
  onInput: (value: number) => void
  min?: number
  max?: number
  step?: number
  disabled?: boolean
}) {
  return (
    <input
      type="number"
      value={props.value}
      min={props.min}
      max={props.max}
      step={props.step}
      disabled={props.disabled}
      onInput={(e) => {
        const next = Number(e.currentTarget.value)
        if (!Number.isNaN(next)) props.onInput(next)
      }}
      class={
        inputClass +
        (props.disabled ? 'bg-steel-50 text-steel-500 cursor-not-allowed' : '')
      }
    />
  )
}

function TextAreaInput(props: {
  value: string
  onInput: (value: string) => void
  rows?: number
  mono?: boolean
  placeholder?: string
}) {
  return (
    <textarea
      rows={props.rows ?? 3}
      value={props.value}
      placeholder={props.placeholder}
      onInput={(e) => props.onInput(e.currentTarget.value)}
      class={inputClass + ' resize-y' + (props.mono ? 'font-mono text-xs' : '')}
    />
  )
}

function Select<T extends string>(props: {
  value: T
  options: ReadonlyArray<{ value: T; label: string }>
  onChange: (value: T) => void
  disabled?: boolean
}) {
  return (
    <select
      value={props.value}
      disabled={props.disabled}
      onChange={(e) => props.onChange(e.currentTarget.value as T)}
      class={
        inputClass +
        ' appearance-none bg-[length:1rem] bg-[right_0.75rem_center] bg-no-repeat pr-10' +
        (props.disabled ? 'bg-steel-50 text-steel-500 cursor-not-allowed' : '')
      }
      style={{
        'background-image':
          "url(\"data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' fill='none' stroke='%23656d73' viewBox='0 0 24 24' stroke-width='2'><path d='M19 9l-7 7-7-7'/></svg>\")",
      }}
    >
      <For each={props.options}>
        {(opt) => <option value={opt.value}>{opt.label}</option>}
      </For>
    </select>
  )
}

function Toggle(props: {
  value: boolean
  onChange: (value: boolean) => void
  onLabel?: string
  offLabel?: string
  disabled?: boolean
}) {
  return (
    <div
      class={`border-steel-300 bg-steel-50 inline-flex rounded-none border p-0.5 ${
        props.disabled ? 'opacity-60' : ''
      }`}
    >
      <button
        type="button"
        disabled={props.disabled}
        onClick={() => props.onChange(true)}
        class={`rounded-none px-4 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
          props.value
            ? 'text-ink-900 bg-white shadow-sm'
            : 'text-steel-600 hover:text-ink-900'
        }`}
      >
        {props.onLabel ?? 'On'}
      </button>
      <button
        type="button"
        disabled={props.disabled}
        onClick={() => props.onChange(false)}
        class={`rounded-none px-4 py-1.5 text-xs font-medium transition-colors disabled:cursor-not-allowed ${
          !props.value
            ? 'text-ink-900 bg-white shadow-sm'
            : 'text-steel-600 hover:text-ink-900'
        }`}
      >
        {props.offLabel ?? 'Off'}
      </button>
    </div>
  )
}

function Divider(props: { label: string }) {
  return (
    <div class="flex items-center gap-3 pt-2">
      <span class="tac-label text-steel-500">{props.label}</span>
      <div class="bg-steel-200 h-px flex-1" />
    </div>
  )
}

/**
 * Collapsible group for fields that are rarely changed. Keeps the main view
 * shorter; users can expand to see the details when they need to tune them.
 * Defaults to collapsed.
 */
function Disclosure(props: { label: string; children: JSX.Element }) {
  const [open, setOpen] = createSignal(false)
  return (
    <div class="border-steel-300 bg-steel-50 rounded-none border border-dashed">
      <button
        type="button"
        onClick={() => setOpen(!open())}
        aria-expanded={open() ? 'true' : 'false'}
        class="tac-label text-steel-600 hover:text-ink-900 flex w-full items-center justify-between gap-2 px-4 py-2.5 text-left"
      >
        <span>{props.label}</span>
        <Icon
          path={chevronRight}
          class={`h-3.5 w-3.5 transition-transform ${
            open() ? 'rotate-90' : ''
          }`}
        />
      </button>
      <Show when={open()}>
        <div class="border-steel-200 space-y-5 border-t bg-white p-4">
          {props.children}
        </div>
      </Show>
    </div>
  )
}

function StatusPill(props: { status: ConfigStatus }) {
  const styles: Record<ConfigStatus, string> = {
    live: 'border-olive-600 text-olive-700',
    draft: 'border-steel-300 text-steel-600',
    archived: 'border-steel-300 text-steel-500',
  }
  return (
    <span
      class={`tac-label inline-flex items-center border px-2.5 py-1 whitespace-nowrap ${styles[props.status]}`}
    >
      {props.status}
    </span>
  )
}

function ShareToCollectionButton(props: { configId: string }) {
  const [open, setOpen] = createSignal(false)
  const [collections, setCollections] = createSignal<
    Array<{ id: string; name: string; role: 'owner' | 'member' }>
  >([])
  const [loading, setLoading] = createSignal(false)
  const [working, setWorking] = createSignal<string | undefined>()
  const [notice, setNotice] = createSignal<
    | { type: 'ok'; message: string }
    | { type: 'err'; message: string }
    | undefined
  >()
  let containerEl: HTMLDivElement | undefined

  async function loadCollections() {
    setLoading(true)
    try {
      const rows = await listCollections()
      setCollections(
        rows.map((r) => ({ id: r.id, name: r.name, role: r.role })),
      )
    } catch (err) {
      setNotice({
        type: 'err',
        message:
          err instanceof Error ? err.message : 'Could not load collections.',
      })
    } finally {
      setLoading(false)
    }
  }

  function toggle() {
    setNotice(undefined)
    if (!open()) {
      setOpen(true)
      void loadCollections()
    } else {
      setOpen(false)
    }
  }

  async function shareTo(collectionId: string, name: string) {
    if (working()) return
    setWorking(collectionId)
    setNotice(undefined)
    try {
      await importConfigToCollection(collectionId, props.configId)
      setNotice({
        type: 'ok',
        message: `Copied to "${name}". Your personal config is unchanged.`,
      })
    } catch (err) {
      setNotice({
        type: 'err',
        message: err instanceof Error ? err.message : 'Could not share.',
      })
    } finally {
      setWorking(undefined)
    }
  }

  // Close on outside click.
  onSettled(() => {
    function onDoc(e: MouseEvent) {
      if (!containerEl || !open()) return
      if (e.target instanceof Node && !containerEl.contains(e.target)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  })

  return (
    <div
      ref={containerEl}
      class="relative"
    >
      <button
        type="button"
        onClick={toggle}
        class="border-steel-300 text-steel-700 hover:bg-steel-100 rounded-none border px-4 py-2 text-sm font-medium"
      >
        Share to collection
      </button>
      <Show when={open()}>
        <div class="border-steel-300 absolute right-0 z-30 mt-2 w-72 overflow-hidden rounded-none border bg-white shadow-xl">
          <div class="tac-label border-steel-200 bg-steel-50 text-steel-500 border-b px-4 py-2">
            Pick a collection
          </div>
          <Show
            when={!loading()}
            fallback={
              <div class="text-steel-500 px-4 py-6 text-center text-xs">
                Loading collections…
              </div>
            }
          >
            <Show
              when={collections().length > 0}
              fallback={
                <div class="text-steel-500 px-4 py-6 text-center text-xs">
                  You don't have any collections yet.{' '}
                  <a
                    href="/collections"
                    class="text-ink-900 font-medium hover:underline"
                  >
                    Create one →
                  </a>
                </div>
              }
            >
              <ul class="max-h-64 overflow-auto">
                <For each={collections()}>
                  {(col) => (
                    <li>
                      <button
                        type="button"
                        onClick={() => void shareTo(col.id, col.name)}
                        disabled={working() !== undefined}
                        class="text-ink-900 hover:bg-steel-50 flex w-full items-center justify-between gap-2 px-4 py-2 text-left text-sm disabled:cursor-not-allowed"
                      >
                        <span class="truncate">{col.name}</span>
                        <Show when={working() === col.id}>
                          <span class="text-steel-500 text-xs">Copying…</span>
                        </Show>
                      </button>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          </Show>
          <Show when={notice()}>
            {(noticeAccessor) => {
              const n = noticeAccessor()
              return (
                <div
                  class={`border-t px-4 py-2 text-xs ${
                    n.type === 'ok'
                      ? 'border-olive-300 bg-olive-100 text-olive-800'
                      : 'border-red-200 bg-red-50 text-red-700'
                  }`}
                >
                  {n.message}
                </div>
              )
            }}
          </Show>
        </div>
      </Show>
    </div>
  )
}

function mergeKnownScenarios(
  existing: KnownScenario[],
  incoming: KnownScenario,
): KnownScenario[] {
  const next = [...existing]
  const idx = next.findIndex(
    (k) => k.modId.toUpperCase() === incoming.modId.toUpperCase(),
  )
  if (idx >= 0) {
    next[idx] = incoming
  } else {
    next.push(incoming)
  }
  return next
}

function NotFoundCard(props: { onBack: () => void }) {
  return (
    <div class="mx-auto max-w-md px-6 py-24 text-center">
      <h1 class="text-ink-900 text-2xl font-extrabold tracking-tight uppercase">
        Config not found
      </h1>
      <p class="text-steel-600 mt-2 text-sm">
        That config doesn't exist or has been deleted.
      </p>
      <button
        type="button"
        onClick={() => props.onBack()}
        class="bg-ink-900 hover:bg-ink-800 mt-6 inline-flex items-center gap-2 rounded-none px-5 py-2.5 text-sm font-medium text-white"
      >
        <Icon
          path={arrowLeft}
          class="h-4 w-4"
        />
        Back to configs
      </button>
    </div>
  )
}
