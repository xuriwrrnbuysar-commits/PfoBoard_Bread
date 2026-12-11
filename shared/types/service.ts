export type ServiceBadge = 'pro' | 'verified'

/** Service (gig) row joined with its creator, safe to send to the browser. */
export interface ServiceListItem {
  id: string
  title: string
  category: string
  price: number
  rating: number
  reviewCount: number
  badge: ServiceBadge | null
  imageUrl: string | null
  creatorName: string
  creatorAvatarUrl: string | null
  createdAt: string
}
