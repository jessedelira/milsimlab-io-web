import { useNavigate } from '@solidjs/router'
import { createSignal, Show } from 'solid-js'

import { createConfig } from '../api/services/configs.service'
import {
  NEW_CONFIG_TEMPLATE,
  type SavedConfigDetail,
  type ServerConfigData,
} from '../data/configs'
import { ConfigEditor, type MetaState } from './config-detail'

export function ConfigNew() {
  const navigate = useNavigate()
  const [saveError, setSaveError] = createSignal<string | undefined>()

  const initial: SavedConfigDetail = {
    id: 'new',
    name: '',
    description: '',
    scenario: 'Conflict',
    scenarioPath: 'Missions/23_Campaign.conf',
    maxPlayers: NEW_CONFIG_TEMPLATE.game.maxPlayers,
    modCount: 0,
    crossPlatform: NEW_CONFIG_TEMPLATE.game.crossPlatform,
    lastEdited: 'Just now',
    status: 'draft',
    config: NEW_CONFIG_TEMPLATE,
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
              class="rounded-none bg-ink-900 px-3 py-1.5 text-xs font-medium whitespace-nowrap text-white hover:bg-ink-800"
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
