import type {
  ConfigStatus,
  KnownScenario,
  SavedConfigSummary,
  ServerConfigData,
} from '../../data/configs'
import { apiClient } from '../apiClient'

/* ===========================================================
 * API DTOs (what the backend returns), keep distinct from the
 * UI-side SavedConfigSummary so callers can map deliberately.
 * =========================================================== */

interface ApiConfigSummary {
  id: string
  name: string
  description: string
  status: ConfigStatus
  scenarioId: string
  maxPlayers: number
  modCount: number
  crossPlatform: boolean
  collectionId: string | null
  createdAt: string
  updatedAt: string
}

interface ApiConfigDetail extends ApiConfigSummary {
  serverConfig: ServerConfigData
  campaignGuide: string
  knownScenarios?: KnownScenario[]
  // True when the API stripped passwords for a non-owner of the collection.
  // The editor can use this to show a "passwords hidden" hint.
  passwordsMasked?: boolean
  // True when the requester owns this config (can enable/disable sharing).
  isOwner?: boolean
  // Public share-link token for the operation guide (owner only); null/absent
  // when sharing is disabled.
  shareToken?: string | null
}

export interface SavedConfigDetailFromApi {
  id: string
  name: string
  description: string
  status: ConfigStatus
  scenario: string
  scenarioPath: string
  maxPlayers: number
  modCount: number
  crossPlatform: boolean
  lastEdited: string
  collectionId: string | null
  config: ServerConfigData
  campaignGuide: string
  knownScenarios: KnownScenario[]
  passwordsMasked: boolean
  isOwner: boolean
  shareToken: string | null
  updatedAt: string
  createdAt: string
}

interface ConfigPayload {
  name: string
  description: string
  status: ConfigStatus
  serverConfig: ServerConfigData
  campaignGuide: string
}

/* ===========================================================
 * Mapping helpers
 * =========================================================== */

// Strip the hash prefix from "{HASH}Missions/Foo.conf" → "Missions/Foo.conf".
export function scenarioPath(scenarioId: string): string {
  return scenarioId.replace(/^\{[^}]+\}/, '')
}

export function scenarioLabel(scenarioId: string): string {
  const path = scenarioPath(scenarioId)
  const file = path.split('/').pop() ?? path
  return file.replace(/\.conf$/, '') || 'Scenario'
}

function summaryFromApi(c: ApiConfigSummary): SavedConfigSummary {
  return {
    id: c.id,
    name: c.name,
    description: c.description,
    status: c.status,
    scenario: scenarioLabel(c.scenarioId),
    scenarioPath: scenarioPath(c.scenarioId),
    maxPlayers: c.maxPlayers,
    modCount: c.modCount,
    crossPlatform: c.crossPlatform,
    lastEdited: relativeTime(c.updatedAt),
    collectionId: c.collectionId,
  }
}

function detailFromApi(c: ApiConfigDetail): SavedConfigDetailFromApi {
  return {
    ...summaryFromApi(c),
    config: c.serverConfig,
    campaignGuide: c.campaignGuide,
    knownScenarios: c.knownScenarios ?? [],
    passwordsMasked: Boolean(c.passwordsMasked),
    isOwner: Boolean(c.isOwner),
    shareToken: c.shareToken ?? null,
    updatedAt: c.updatedAt,
    createdAt: c.createdAt,
  }
}

export function relativeTime(isoString: string): string {
  const then = new Date(isoString).getTime()
  const diffMs = Date.now() - then
  const m = Math.floor(diffMs / 60000)
  if (m < 1) return 'Just now'
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  if (d < 30) return `${d}d ago`
  return new Date(isoString).toLocaleDateString()
}

/* ===========================================================
 * In-memory single-config cache
 *
 * Purpose: kill the white "Loading…" flash when the user toggles
 * between /configs/:id and /configs/:id/guide. Both routes mount
 * independently and each kicks off its own getConfig(id) call;
 * without a cache the second tab repaints from scratch.
 *
 * Rules:
 *  - The cache is an optimization, never the source of truth.
 *  - TTL is short on purpose: tab swaps happen in seconds; if the
 *    user wanders off and comes back later we'd rather re-fetch.
 *  - Any mutation (update/delete/duplicate) invalidates the entry
 *    so the next read pulls fresh data from the server.
 * =========================================================== */

const CONFIG_CACHE_TTL_MS = 30_000

interface ConfigCacheEntry {
  data: SavedConfigDetailFromApi
  fetchedAt: number
}

const configCache = new Map<string, ConfigCacheEntry>()

export function invalidateConfig(id: string): void {
  configCache.delete(id)
}

export function invalidateAllConfigs(): void {
  configCache.clear()
}

function readCachedConfig(id: string): SavedConfigDetailFromApi | undefined {
  const entry = configCache.get(id)
  if (!entry) return undefined
  if (Date.now() - entry.fetchedAt > CONFIG_CACHE_TTL_MS) {
    configCache.delete(id)
    return undefined
  }
  return entry.data
}

function writeCachedConfig(id: string, data: SavedConfigDetailFromApi): void {
  configCache.set(id, { data, fetchedAt: Date.now() })
}

/* ===========================================================
 * Public API
 * =========================================================== */

export async function listConfigs(): Promise<SavedConfigSummary[]> {
  const { data } = await apiClient.get<{ configs: ApiConfigSummary[] }>(
    '/configs',
  )
  return data.configs.map(summaryFromApi)
}

export async function getConfig(id: string): Promise<SavedConfigDetailFromApi> {
  const cached = readCachedConfig(id)
  if (cached) return cached
  const { data } = await apiClient.get<{ config: ApiConfigDetail }>(
    `/configs/${id}`,
  )
  const detail = detailFromApi(data.config)
  writeCachedConfig(id, detail)
  return detail
}

export async function createConfig(
  payload: ConfigPayload,
): Promise<SavedConfigDetailFromApi> {
  const { data } = await apiClient.post<{ config: ApiConfigDetail }>(
    '/configs',
    payload,
  )
  const detail = detailFromApi(data.config)
  writeCachedConfig(detail.id, detail)
  return detail
}

export async function updateConfig(
  id: string,
  payload: ConfigPayload,
): Promise<SavedConfigDetailFromApi> {
  const { data } = await apiClient.put<{ config: ApiConfigDetail }>(
    `/configs/${id}`,
    payload,
  )
  const detail = detailFromApi(data.config)
  // Replace the cached copy with the fresh server response so the
  // next tab swap reflects the just-saved values immediately.
  writeCachedConfig(id, detail)
  return detail
}

export async function deleteConfig(id: string): Promise<void> {
  await apiClient.delete(`/configs/${id}`)
  invalidateConfig(id)
}

export interface ConfigRevision {
  id: string
  createdAt: string
  /** Human-readable change lines, e.g. 'Renamed "A" to "B"'. */
  changes: string[]
  editorUsername: string | null
}

/** Newest-first change log for a config. */
export async function listRevisions(id: string): Promise<ConfigRevision[]> {
  const { data } = await apiClient.get<{ revisions: ConfigRevision[] }>(
    `/configs/${id}/revisions`,
  )
  return data.revisions
}

export async function duplicateConfig(
  id: string,
): Promise<SavedConfigDetailFromApi> {
  const { data } = await apiClient.post<{ config: ApiConfigDetail }>(
    `/configs/${id}/duplicate`,
  )
  const detail = detailFromApi(data.config)
  writeCachedConfig(detail.id, detail)
  return detail
}
