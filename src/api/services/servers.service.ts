import { apiClient } from '../apiClient'

export interface LiveServerMod {
  modId: string
  name: string
  version?: string
}

export interface LiveServerInfo {
  battlemetricsId: string
  name: string
  ip: string
  port: number
  status: string
  players: number
  maxPlayers: number
  /** Human-readable scenario name as reported by the server. */
  scenarioName: string | null
  /**
   * The real `game.scenarioId` when the API could resolve it (vanilla
   * scenarios and cached workshop mods). Null means the user has to pick
   * the scenario manually in the editor.
   */
  scenarioId: string | null
  /** Parent mods only — the list a serverconfig actually declares. */
  mods: LiveServerMod[]
  /**
   * Mods the server had loaded that another mod in the list depends on.
   * Excluded from `mods`; Reforger downloads them automatically.
   */
  dependencyMods: LiveServerMod[]
  /**
   * False when the API couldn't verify every mod's dependencies — some
   * entries in `mods` may be auto-downloaded children it couldn't prove.
   */
  dependenciesResolved: boolean
}

/** Lightweight row returned by name search — enough to pick a server from. */
export interface LiveServerSummary {
  battlemetricsId: string
  name: string
  ip: string
  port: number
  status: string
  players: number
  maxPlayers: number
  scenarioName: string | null
  modCount: number
}

export async function lookupServer(
  ip: string,
  port: number,
): Promise<LiveServerInfo> {
  const { data } = await apiClient.post<{ server: LiveServerInfo }>(
    '/servers/lookup',
    { ip, port },
  )
  return data.server
}

export async function searchServers(
  query: string,
): Promise<LiveServerSummary[]> {
  const { data } = await apiClient.get<{ servers: LiveServerSummary[] }>(
    '/servers/search',
    { params: { q: query } },
  )
  return data.servers
}
