import type { JobRequestStatus } from './dashboard'

export interface WorkspaceFile {
  id: string
  fileName: string
  mimeType: string
  sizeBytes: number
  downloadUrl: string
  uploadedByName: string
  uploadedByRole: 'creator' | 'client'
  createdAt: string
}

export interface WorkspaceComment {
  id: string
  body: string
  authorName: string
  authorRole: 'creator' | 'client'
  createdAt: string
}

export type WorkspaceStageStatus = 'completed' | 'active' | 'pending'

export interface WorkspaceStage {
  number: number
  title: string
  detail: string
  amount: number
  durationDays: number
  status: WorkspaceStageStatus
  files: WorkspaceFile[]
  comments: WorkspaceComment[]
}

export interface WorkspaceOrder {
  id: string
  code: string
  title: string
  status: JobRequestStatus
  stage: number
  totalStages: number
  budget: number
  durationDays: number
  viewerRole: 'creator' | 'client'
  creatorName: string
  creatorUsername: string
  clientName: string
  clientProject: string
}

export interface WorkspaceResponse {
  order: WorkspaceOrder
  stages: WorkspaceStage[]
  canApprove: boolean
}
