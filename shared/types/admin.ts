export interface AdminMonthlyPoint {
  key: string
  label: string
  users: number
  orders: number
}

export interface AdminUserItem {
  id: string
  username: string
  email: string
  displayName: string
  avatarUrl: string | null
  role: 'creator' | 'client' | 'admin'
  needsReview: boolean
  joinedAt: string
}

export interface AdminOverviewResponse {
  stats: {
    totalUsers: number
    activeOrders: number
    monthlyTransactionTotal: number
    pendingReports: number
    monthlyUserChangePercent: number
    monthlyTransactionChangePercent: number
  }
  monthly: AdminMonthlyPoint[]
  recentUsers: AdminUserItem[]
}

export interface AdminUserUpdateResponse {
  user: {
    id: string
    username: string
    role: 'creator' | 'client' | 'admin'
  }
}

export interface AdminCategoryItem {
  id: string
  name: string
  description: string
  active: boolean
  portfolioCount: number
}

export interface AdminCategoriesResponse {
  categories: AdminCategoryItem[]
  tags: Array<{ id: string; name: string }>
}

export interface AdminReportItem {
  id: string
  code: string
  reporterName: string
  reporterUsername: string
  targetType: 'user' | 'portfolio' | 'service' | 'message'
  targetRef: string
  targetLabel: string
  reason: string
  detail: string
  status: 'pending' | 'reviewing' | 'resolved' | 'dismissed'
  canHideTarget: boolean
  createdAt: string
}

export interface AdminAuditLogItem {
  id: string
  adminName: string
  adminUsername: string
  action: string
  detail: string
  createdAt: string
}

export interface AdminReportsResponse {
  reports: AdminReportItem[]
  logs: AdminAuditLogItem[]
}

export interface AdminBannerItem {
  id: string
  title: string
  subtitle: string
  imageUrl: string
  linkUrl: string
  status: 'draft' | 'published'
  sortOrder: number
  updatedAt: string
}

export interface AdminFeaturedItem {
  id: string
  type: 'creator' | 'portfolio'
  refId: string
  label: string
  title: string
  subtitle: string
  imageUrl: string | null
  href: string
  pinned: boolean
}

export interface AdminSiteContentResponse {
  banners: AdminBannerItem[]
  featured: AdminFeaturedItem[]
  creatorOptions: Array<{ id: string; name: string; username: string }>
  portfolioOptions: Array<{ id: string; title: string }>
}
