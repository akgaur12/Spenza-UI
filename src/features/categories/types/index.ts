export interface CategoryListItem {
  id: string
  name: string
  icon: string | null
  is_system: boolean
  /** False only for the user's own archived categories (returned with `status=archived|all`). */
  is_active: boolean
}

export interface CategoryListResponse {
  items: CategoryListItem[]
}

export type CategoryListStatus = 'active' | 'archived' | 'all'

export interface CategoryListParams {
  search?: string
  status?: CategoryListStatus
}

export interface CategoryCreateRequest {
  name: string
  icon?: string | null
}

export interface CategoryResponse {
  id: string
  name: string
  icon: string | null
  is_system: boolean
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface CategoryUpdateRequest {
  name?: string
  icon?: string | null
}

/** A category merged with its all-time expense count/total, computed client-side from analytics data. */
export interface CategoryWithStats extends CategoryListItem {
  expense_count: number
  total: string
}
