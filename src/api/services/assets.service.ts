import { apiClient } from '../apiClient'

export interface ConfigAsset {
  id: string
  configId: string
  uploaderId: string
  uploaderUsername: string | null
  filename: string
  mimeType: string
  sizeBytes: number
  createdAt: string
  viewUrl: string
}

interface UploadUrlResponse {
  uploadUrl: string
  storageKey: string
  expiresAt: string
}

export async function listAssets(configId: string): Promise<ConfigAsset[]> {
  const { data } = await apiClient.get<{ assets: ConfigAsset[] }>(
    `/configs/${configId}/assets`,
  )
  return data.assets
}

export async function requestUploadUrl(
  configId: string,
  payload: { filename: string; mimeType: string; sizeBytes: number },
): Promise<UploadUrlResponse> {
  const { data } = await apiClient.post<UploadUrlResponse>(
    `/configs/${configId}/assets/upload-url`,
    payload,
  )
  return data
}

export async function confirmAsset(
  configId: string,
  payload: {
    storageKey: string
    filename: string
    mimeType: string
    sizeBytes: number
  },
): Promise<ConfigAsset> {
  const { data } = await apiClient.post<{ asset: ConfigAsset }>(
    `/configs/${configId}/assets`,
    payload,
  )
  return data.asset
}

export async function deleteAsset(
  configId: string,
  assetId: string,
): Promise<void> {
  await apiClient.delete(`/configs/${configId}/assets/${assetId}`)
}

/**
 * Two-step upload: get a presigned PUT URL, upload the bytes directly to
 * the bucket, then confirm. The browser never streams bytes through our API.
 */
export async function uploadImage(
  configId: string,
  file: File,
): Promise<ConfigAsset> {
  const { uploadUrl, storageKey } = await requestUploadUrl(configId, {
    filename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  })

  const putResponse = await fetch(uploadUrl, {
    method: 'PUT',
    body: file,
    headers: {
      'Content-Type': file.type,
    },
  })
  if (!putResponse.ok) {
    throw new Error(
      `Upload failed: bucket returned ${putResponse.status}.`,
    )
  }

  return confirmAsset(configId, {
    storageKey,
    filename: file.name,
    mimeType: file.type,
    sizeBytes: file.size,
  })
}
