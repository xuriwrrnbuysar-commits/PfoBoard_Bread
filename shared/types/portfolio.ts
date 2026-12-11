export type PortfolioStatus = 'available' | 'full'

export interface PortfolioProcessStep {
  title: string
  detail: string
}

export interface PortfolioCreator {
  id: string
  username: string
  name: string
  avatarUrl: string | null
  bio: string | null
  specialties: string
  rating: number
  completedJobs: number
  responseTime: string
  startingPrice: number
  available: boolean
}

export interface PortfolioListItem {
  id: string
  title: string
  tags: string
  creator: string
  likes: number
  status: PortfolioStatus
  category: string
  image: string
  publishedAt: string
}

export interface PortfolioDetail {
  id: string
  title: string
  category: string
  tags: string
  description: string
  coverImage: string
  images: string[]
  tools: string[]
  processSteps: PortfolioProcessStep[]
  startingPrice: number
  likes: number
  views: number
  status: PortfolioStatus
  publishedAt: string
  creator: PortfolioCreator
}

export interface PortfolioDetailResponse {
  portfolio: PortfolioDetail
}
