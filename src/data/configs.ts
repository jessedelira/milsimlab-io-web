export type ConfigStatus = 'live' | 'draft' | 'archived'

export interface Mod {
  modId: string
  name: string
  // Optional per the Bohemia wiki: "If it missing, the latest mod version
  // will be used." We omit the key entirely when blank so Reforger picks up
  // the auto-latest behavior. An empty string here would NOT trigger that.
  version?: string
}

export interface SavedConfigSummary {
  id: string
  name: string
  description: string
  scenario: string
  scenarioPath: string
  maxPlayers: number
  modCount: number
  crossPlatform: boolean
  lastEdited: string
  status: ConfigStatus
  // null = personal. Set = lives inside a collection.
  collectionId: string | null
}

export interface ServerConfigData {
  bindAddress: string
  bindPort: number
  publicAddress: string
  publicPort: number
  a2s: { address: string; port: number }
  rcon: {
    address: string
    port: number
    password: string
    permission: 'monitor' | 'admin'
    blacklist: string[]
    whitelist: string[]
  }
  game: {
    name: string
    password: string
    passwordAdmin: string
    admins: string[]
    scenarioId: string
    maxPlayers: number
    visible: boolean
    crossPlatform: boolean
    supportedPlatforms: string[]
    gameProperties: {
      serverMaxViewDistance: number
      serverMinGrassDistance: number
      networkViewDistance: number
      disableThirdPerson: boolean
      fastValidation: boolean
      battlEye: boolean
      VONDisableUI: boolean
      VONDisableDirectSpeechUI: boolean
      missionHeader: Record<string, unknown>
    }
    mods: Mod[]
  }
  operating: {
    lobbyPlayerSynchronise: boolean
    playerSaveTime: number
    disableAI: boolean
    aiLimit: number
    slotReservationTimeout: number
  }
}

export interface KnownScenario {
  modId: string
  modName: string
  scenarios: Array<{ name: string; gameId: string; gameMode: string | null }>
}

export interface SavedConfigDetail extends SavedConfigSummary {
  description: string
  config: ServerConfigData
  campaignGuide: string
  /**
   * Scenarios discovered from the workshop cache for each mod in the config.
   * Powers the "Pick from your mods" dropdown on the Scenario field.
   */
  knownScenarios: KnownScenario[]
  /**
   * True when the API redacted password fields because the viewer isn't the
   * owner of the parent collection. Optional so existing callers building
   * fresh configs (e.g. /configs/new) don't need to set it.
   */
  passwordsMasked?: boolean
}

/**
 * Recursively fill in missing fields on a serverConfig blob using
 * NEW_CONFIG_TEMPLATE as the source of truth for defaults. User-supplied
 * values always win; only undefined / null branches get backfilled. Extra
 * fields the user has (that the template doesn't model) are preserved.
 *
 * Used at both import time (so the DB row is well-formed) and at load time
 * (so editor renders never crash on a Reforger JSON that omitted optional
 * keys like `game.admins` or `operating.disableAI`).
 */
export function normalizeServerConfig(incoming: unknown): ServerConfigData {
  return mergeDeep(
    NEW_CONFIG_TEMPLATE as unknown as Record<string, unknown>,
    (incoming ?? {}) as Record<string, unknown>,
  ) as unknown as ServerConfigData
}

function mergeDeep(
  template: Record<string, unknown>,
  incoming: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const key of Object.keys(template)) {
    const t = template[key]
    const i = incoming[key]
    if (i === undefined || i === null) {
      out[key] = t
    } else if (
      typeof t === 'object' &&
      t !== null &&
      !Array.isArray(t) &&
      typeof i === 'object' &&
      !Array.isArray(i)
    ) {
      out[key] = mergeDeep(
        t as Record<string, unknown>,
        i as Record<string, unknown>,
      )
    } else {
      out[key] = i
    }
  }
  for (const key of Object.keys(incoming)) {
    if (!(key in out)) out[key] = incoming[key]
  }
  return out
}

/**
 * Starting JSON for a brand-new config. Mirrors the Bohemia wiki template
 * with a few opinionated defaults.
 */
export const NEW_CONFIG_TEMPLATE: ServerConfigData = {
  bindAddress: '0.0.0.0',
  bindPort: 7930,
  publicAddress: '',
  publicPort: 7930,
  a2s: { address: '0.0.0.0', port: 7931 },
  rcon: {
    address: '0.0.0.0',
    port: 7932,
    password: 'ChangeMeRcon',
    permission: 'monitor',
    blacklist: [],
    whitelist: [],
  },
  game: {
    name: 'Reforger Server',
    password: '',
    passwordAdmin: 'ChangeMe123',
    admins: [],
    scenarioId: '{ECC61978EDCC2B5A}Missions/23_Campaign.conf',
    maxPlayers: 40,
    visible: true,
    crossPlatform: true,
    supportedPlatforms: ['PLATFORM_PC'],
    gameProperties: {
      serverMaxViewDistance: 1600,
      serverMinGrassDistance: 50,
      networkViewDistance: 1500,
      disableThirdPerson: false,
      fastValidation: true,
      battlEye: true,
      VONDisableUI: true,
      VONDisableDirectSpeechUI: true,
      missionHeader: {},
    },
    mods: [],
  },
  operating: {
    lobbyPlayerSynchronise: true,
    playerSaveTime: 120,
    disableAI: false,
    aiLimit: -1,
    slotReservationTimeout: 60,
  },
}
