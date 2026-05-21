import { apiClient } from '../apiClient'

export interface WorkshopScenario {
  name: string
  gameId: string
  gameMode: string | null
  authorName: string | null
  playerCount: number | null
}

export interface WorkshopMod {
  id: string
  name: string
  summary: string
  description: string
  author: { id: string; name: string }
  latestVersion: string
  gameVersion: string | null
  sizeBytes: number
  subscriberCount: number
  downloadCount: number
  rating: number
  ratingCount: number
  tags: string[]
  license: string | null
  thumbnailUrl: string | null
  screenshotUrls: string[]
  scenarios: WorkshopScenario[]
}

export interface WorkshopSearchHit {
  id: string
  name: string
  summary: string
  authorName: string
  latestVersion: string
  subscriberCount: number
  downloadCount: number
  rating: number
  thumbnailUrl: string | null
}

export async function lookupMod(modIdOrUrl: string): Promise<WorkshopMod> {
  const { data } = await apiClient.post<{ mod: WorkshopMod }>(
    '/workshop/lookup',
    { modIdOrUrl },
  )
  return data.mod
}

export async function searchMods(query: string): Promise<WorkshopSearchHit[]> {
  const { data } = await apiClient.post<{ hits: WorkshopSearchHit[] }>(
    '/workshop/search',
    { query },
  )
  return data.hits
}

// Heuristic: anything that already contains a 16-char hex ID (with or without
// the workshop/ URL prefix) is treated as a precise lookup; otherwise we send
// it to search.
export function looksLikeModId(input: string): boolean {
  return /[0-9A-F]{16}/i.test(input)
}

// Helpers shared between the input box and the editable mods table.
export function extractModId(input: string): string | null {
  const m = input.trim().match(/[0-9A-F]{16}/i)
  return m ? m[0].toUpperCase() : null
}

export function isValidModId(input: string): boolean {
  return /^[0-9A-F]{16}$/i.test(input.trim())
}
