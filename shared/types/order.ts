import type { JobRequestStatus } from './dashboard'

export interface OrderStage {
  position: number
  title: string
  detail: string
  durationDays: number
  amount: number
}

export interface OrderCreator {
  username: string
  name: string
  avatarUrl: string | null
  specialties: string
  rating: number
  completedJobs: number
  responseTime: string
}

export interface OrderServiceRef {
  id: string
  title: string
  coverImage: string
  category: string
}

export interface OrderPackageRef {
  name: string
  price: number
  revisions: number
  deliveryDays: number
}

export interface OrderDetail {
  id: string
  code: string
  title: string
  brief: string
  usageNote: string
  clientName: string
  clientProject: string
  budget: number
  durationDays: number
  status: JobRequestStatus
  stage: number
  totalStages: number
  createdAt: string
  viewerRole: 'creator' | 'client'
  reviewed: boolean
  service: OrderServiceRef | null
  package: OrderPackageRef | null
  creator: OrderCreator
  stages: OrderStage[]
}

export interface OrderDetailResponse {
  order: OrderDetail
}
