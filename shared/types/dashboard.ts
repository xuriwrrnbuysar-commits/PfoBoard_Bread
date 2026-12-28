export type JobRequestStatus =
  | 'new'
  | 'accepted'
  | 'declined'
  | 'in_progress'
  | 'completed'

export interface JobRequest {
  id: string
  code: string
  serviceId: string | null
  clientName: string
  clientProject: string
  title: string
  budget: number
  durationDays: number
  status: JobRequestStatus
  stage: number
  totalStages: number
  createdAt: string
}

export interface DashboardSummary {
  newRequests: number
  inProgress: number
  publishedPortfolios: number
  portfolioViews: number
  completedJobs: number
  totalBudget: number
}

export interface DashboardResponse {
  summary: DashboardSummary
  requests: JobRequest[]
}
