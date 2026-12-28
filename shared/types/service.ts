import type { PortfolioStatus } from './portfolio'

export interface ServicePackage {
  id: string
  name: string
  price: number
  description: string
  deliverables: string[]
  revisions: number
  deliveryDays: number
  recommended: boolean
}

export interface ServiceReview {
  id: string
  author: string
  project: string
  rating: number
  text: string
  verified: boolean
  createdAt: string
}

export interface ServiceCreator {
  id: string
  username: string
  name: string
  avatarUrl: string | null
  bio: string | null
  specialties: string
  rating: number
  completedJobs: number
  responseTime: string
  available: boolean
}

export interface ServiceDetail {
  id: string
  title: string
  category: string
  tags: string
  description: string
  coverImage: string
  images: string[]
  status: PortfolioStatus
  rating: number
  reviewCount: number
  creator: ServiceCreator
  packages: ServicePackage[]
  reviews: ServiceReview[]
}

export interface ServiceDetailResponse {
  service: ServiceDetail
}
