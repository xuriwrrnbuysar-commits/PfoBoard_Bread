export interface CollectionWork {
  id: string
  title: string
  coverImage: string
  category: string
  creatorName: string
  likes: number
}

export interface CollectionBoard {
  id: string
  name: string
  description: string
  count: number
  updatedAt: string
  items: CollectionWork[]
}

export interface CollectionsResponse {
  collections: CollectionBoard[]
  savedWorks: CollectionWork[]
}
