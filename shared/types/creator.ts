export interface CreatorListItem {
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
  coverImage: string | null
  portfolioCount: number
}

export interface CreatorListResponse {
  creators: CreatorListItem[]
}

export interface CreatorPortfolioSummary {
  id: string
  title: string
  tags: string
  category: string
  image: string
  likes: number
  startingPrice: number
  publishedAt: string
}

export interface CreatorProfile extends CreatorListItem {
  followerCount: number
  reviewCount: number
  isFollowing: boolean
}

export interface CreatorReview {
  id: string
  serviceId: string | null
  serviceTitle: string
  author: string
  project: string
  rating: number
  text: string
  verified: boolean
  createdAt: string
}

export interface CreatorProfileResponse {
  creator: CreatorProfile
  portfolios: CreatorPortfolioSummary[]
  reviews: CreatorReview[]
}

export interface FollowToggleResponse {
  following: boolean
  followerCount: number
}
