import { useLocation, useNavigate } from '@solidjs/router'
import { createSignal, Show, untrack } from 'solid-js'

import { createConfig } from '../api/services/configs.service'
import type { LiveServerInfo } from '../api/services/servers.service'
import {
  NEW_CONFIG_TEMPLATE,
  type SavedConfigDetail,
  type ServerConfigData,
} from '../data/configs'
import { ConfigEditor, type MetaState } from './config-detail'

export function ConfigNew() {
  const navigate = useNavigate()
  const location = useLocation<{ copyFromServer?: LiveServerInfo }>()
  const [saveError, setSaveError] = createSignal<string | undefined>()

  // Set when the user arrived via "Copy from existing server" on the
  // dashboard: the live server's mods/scenario/name get baked into the
  // template before the editor mounts.
  const copied = untrack(() => location.state?.copyFromServer)

  const config: ServerConfigData = structuredClone(NEW_CONFIG_TEMPLATE)
  if (copied) {
    config.game.name = copied.name
    if (copied.maxPlayers > 0) config.game.maxPlayers = copied.maxPlayers
    config.game.mods = copied.mods.map((m) =>
      m.version
        ? { modId: m.modId, name: m.name, version: m.version }
        : { modId: m.modId, name: m.name },
    )
    // When the scenario couldn't be resolved to an ID, blank it out so the
    // editor's required-field validation makes the user pick one, instead of
    // silently keeping the template's Conflict - Everon scenario.
    config.game.scenarioId = copied.scenarioId ?? ''
  }

  const initial: SavedConfigDetail = {
    id: 'new',
    name: copied?.name ?? '',
    description: copied
      ? `Copied from live server ${copied.ip}:${copied.port}.`
      : '',
    scenario: copied?.scenarioName ?? 'Conflict',
    scenarioPath: config.game.scenarioId.replace(/^\{[0-9A-F]+\}/i, ''),
    maxPlayers: config.game.maxPlayers,
    modCount: config.game.mods.length,
    crossPlatform: config.game.crossPlatform,
    lastEdited: 'Just now',
    status: 'draft',
    config,
    campaignGuide: '',
    knownScenarios: [],
    collectionId: null,
  }

  async function handleSave(
    meta: MetaState,
    config: ServerConfigData,
    campaignGuide: string,
  ) {
    setSaveError(undefined)
    try {
      const created = await createConfig({
        name: meta.name,
        description: meta.description,
        status: meta.status,
        serverConfig: config,
        campaignGuide,
      })
      navigate(`/configs/${created.id}`)
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Could not save the config.',
      )
      throw err // let ConfigEditor surface its own error state too
    }
  }

  return (
    <>
      <Show when={saveError()}>
        <div class="sticky top-16 z-30 mx-auto mt-2 max-w-2xl rounded-none border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700 shadow-sm">
          <div class="flex items-start justify-between gap-3">
            <div>
              <p class="font-semibold text-red-900">Couldn't save:</p>
              <p class="mt-0.5">{saveError()}</p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/checkout?tier=pro')}
              class="bg-ink-900 hover:bg-ink-800 rounded-none px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white"
            >
              Upgrade to Pro
            </button>
          </div>
        </div>
      </Show>
      <ConfigEditor
        initial={initial}
        mode="create"
        onBack={() => navigate('/home')}
        onDiscard={() => navigate('/home')}
        onSave={handleSave}
        saveLabel="Create config"
      />
    </>
  )
}
