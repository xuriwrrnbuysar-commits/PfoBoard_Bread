interface ApiErrorShape {
  statusMessage?: string
  message?: string
  data?: {
    statusMessage?: string
    message?: string
  }
}

/** Extract the most useful (Thai) message from an ofetch/Nitro error. */
export function getApiErrorMessage(
  error: unknown,
  fallback = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง',
): string {
  const err = error as ApiErrorShape | undefined
  const message =
    err?.data?.statusMessage ||
    err?.data?.message ||
    err?.statusMessage ||
    err?.message

  if (!message || message === 'Fetch Error' || message.startsWith('[')) return fallback
  return message
}
