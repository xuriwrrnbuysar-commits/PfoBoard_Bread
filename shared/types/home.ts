import type { CreatorListItem } from './creator'
import type { PortfolioListItem } from './portfolio'

export interface HomeBanner {
  id: string
  title: string
  subtitle: string
  imageUrl: string
  linkUrl: string
}

export interface HomeCategory {
  id: string
  label: string
  icon: string
  image: string
}

export interface HomeFeaturedCreator extends CreatorListItem {
  featuredId: string
  label: string
}

export interface HomeFeaturedPortfolio extends PortfolioListItem {
  featuredId: string
  label: string
}

export interface HomeStats {
  creators: number
  portfolios: number
  averageRating: number
}

export interface HomeResponse {
  banners: HomeBanner[]
  categories: HomeCategory[]
  featuredCreators: HomeFeaturedCreator[]
  featuredPortfolios: HomeFeaturedPortfolio[]
  popularTags: string[]
  stats: HomeStats
}
