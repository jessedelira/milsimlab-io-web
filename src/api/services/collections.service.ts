import { apiClient } from '../apiClient'

export interface CollectionSummary {
  id: string
  name: string
  description: string
  ownerId: string
  configCount: number
  memberCount: number
  role: 'owner' | 'member'
  createdAt: string
  updatedAt: string
}

export interface CollectionMember {
  userId: string
  username: string
  email: string
  addedAt: string
  canEdit: boolean
}

export interface PendingInvite {
  userId: string
  username: string
  email: string
  invitedAt: string
}

export interface CollectionConfig {
  id: string
  name: string
  status: string
  scenarioId: string
  maxPlayers: number
  modCount: number
  crossPlatform: boolean
  updatedAt: string
  // Last-editor attribution. May differ from the original creator on shared
  // configs (any Pro member of the collection can edit).
  lastEditorId: string
  lastEditorUsername: string
}

export interface CollectionDetail {
  id: string
  name: string
  description: string
  ownerId: string
  role: 'owner' | 'member'
  members: CollectionMember[]
  pendingInvites: PendingInvite[]
  configs: CollectionConfig[]
  createdAt: string
  updatedAt: string
}

export interface InvitationSummary {
  collectionId: string
  name: string
  description: string
  invitedAt: string
  invitedByUsername: string
}

export async function listCollections(): Promise<CollectionSummary[]> {
  const { data } = await apiClient.get<{ collections: CollectionSummary[] }>(
    '/collections',
  )
  return data.collections
}

export async function listInvitations(): Promise<InvitationSummary[]> {
  const { data } = await apiClient.get<{ invitations: InvitationSummary[] }>(
    '/collections/invitations',
  )
  return data.invitations
}

export async function getCollection(id: string): Promise<CollectionDetail> {
  const { data } = await apiClient.get<{ collection: CollectionDetail }>(
    `/collections/${id}`,
  )
  return data.collection
}

export async function createCollection(payload: {
  name: string
  description: string
}): Promise<CollectionSummary> {
  const { data } = await apiClient.post<{ collection: CollectionSummary }>(
    '/collections',
    payload,
  )
  return data.collection
}

export async function updateCollection(
  id: string,
  payload: { name: string; description: string },
): Promise<CollectionSummary> {
  const { data } = await apiClient.put<{ collection: CollectionSummary }>(
    `/collections/${id}`,
    payload,
  )
  return data.collection
}

export async function deleteCollection(id: string): Promise<void> {
  await apiClient.delete(`/collections/${id}`)
}

export async function inviteMember(
  collectionId: string,
  username: string,
): Promise<void> {
  await apiClient.post(`/collections/${collectionId}/members`, {
    username,
  })
}

export async function removeMember(
  collectionId: string,
  userId: string,
): Promise<void> {
  await apiClient.delete(`/collections/${collectionId}/members/${userId}`)
}

export async function acceptInvitation(collectionId: string): Promise<void> {
  await apiClient.post(`/collections/${collectionId}/accept`)
}

export async function declineInvitation(collectionId: string): Promise<void> {
  await apiClient.post(`/collections/${collectionId}/decline`)
}

/**
 * Copy a personal config into a collection. Creates a new row with a new id;
 * the original stays untouched. Editing one never affects the other.
 */
export async function importConfigToCollection(
  collectionId: string,
  sourceConfigId: string,
): Promise<{ id: string }> {
  const { data } = await apiClient.post<{ config: { id: string } }>(
    `/collections/${collectionId}/configs/import`,
    { sourceConfigId },
  )
  return data.config
}
