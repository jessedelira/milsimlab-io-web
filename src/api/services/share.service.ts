import { apiClient } from '../apiClient'

export interface PublicGuideImage {
  id: string
  filename: string
  mimeType: string
  viewUrl: string
}

export interface PublicGuide {
  name: string
  campaignGuide: string
  updatedAt: string
  images: PublicGuideImage[]
}

/** Public, no-auth fetch of a shared operation guide by its token. */
export async function getPublicGuide(token: string): Promise<PublicGuide> {
  const { data } = await apiClient.get<{ guide: PublicGuide }>(
    `/share/${token}`,
  )
  return data.guide
}

/** Owner action: enable (or fetch) the config's public share token. */
export async function enableShareLink(configId: string): Promise<string> {
  const { data } = await apiClient.post<{ shareToken: string }>(
    `/configs/${configId}/share`,
  )
  return data.shareToken
}

/** Owner action: revoke the config's public share link. */
export async function disableShareLink(configId: string): Promise<void> {
  await apiClient.delete(`/configs/${configId}/share`)
}
