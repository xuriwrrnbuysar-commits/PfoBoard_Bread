import type { PortfolioStatus } from './portfolio'

export interface ManagedPortfolio {
  id: string
  title: string
  category: string
  coverImage: string
  views: number
  likes: number
  status: PortfolioStatus
  isActive: boolean
  packageCount: number
}

export interface ManagedService {
  id: string
  title: string
  category: string
  coverImage: string
  startingPrice: number
  isActive: boolean
  packages: Array<{ name: string; price: number; recommended: boolean }>
}

export interface ManagedWorkspace {
  portfolios: ManagedPortfolio[]
  services: ManagedService[]
  stats: {
    publishedPortfolios: number
    activeServices: number
    totalViews: number
    totalLikes: number
  }
}
