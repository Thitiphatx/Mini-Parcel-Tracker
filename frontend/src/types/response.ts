interface SuccessResponse<T> {
  success: true
  data: T
}

export interface ErrorResponse {
  success: false
  error: {
    code: string
    message: string
  }
}

export type ApiResponse<T> = SuccessResponse<T> | ErrorResponse

export interface Page<T> {
  items: T[]
  total: number
  page: number
  size: number
  total_pages: number
}
