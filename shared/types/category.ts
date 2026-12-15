export interface CategoryOption {
  id: string
  label: string
  icon: string
  image: string
}

export interface CategoryListResponse {
  categories: CategoryOption[]
}
