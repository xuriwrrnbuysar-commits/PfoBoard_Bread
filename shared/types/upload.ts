export interface UploadResponse {
  id: string
  url: string
  mimeType: string
  sizeBytes: number
}

export const IMAGE_UPLOAD_MAX_BYTES = 3 * 1024 * 1024
export const IMAGE_UPLOAD_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
] as const
