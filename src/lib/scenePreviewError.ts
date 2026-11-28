export function scenePreviewErrorCode(failure: unknown): string {
  const message =
    failure instanceof Error ? failure.message : typeof failure === 'string' ? failure : ''
  const status = message.match(/(?:API error\s*\(?|HTTP\s+)([1-5]\d{2})/i)?.[1]
  if (status) return `HTTP ${status}`
  const normalized = message.toLowerCase()
  if (normalized.includes('credential before')) return 'credential_missing'
  if (normalized.includes('vault')) return 'credential_unavailable'
  if (normalized.includes('sign in') || normalized.includes('session')) return 'session_invalid'
  if (normalized.includes('timed out') || normalized.includes('timeout')) return 'timeout'
  if (normalized.includes('empty result') || normalized.includes('empty response'))
    return 'empty_response'
  if (normalized.includes('network') || normalized.includes('connect')) return 'network'
  if (normalized.includes('configure a language model')) return 'model_missing'
  if (normalized.includes('not found') || normalized.includes('not allowed'))
    return 'command_unavailable'
  return 'model_test_failed'
}

export function scenePreviewErrorMessageKey(code: string): string {
  if (code === 'HTTP 429') return 'personalization.rateLimited'
  if (
    [
      'HTTP 401',
      'HTTP 403',
      'credential_missing',
      'credential_unavailable',
      'session_invalid',
    ].includes(code)
  )
    return 'personalization.credentials'
  if (code === 'HTTP 402') return 'personalization.quota'
  if (['network', 'timeout'].includes(code) || /^HTTP 5\d\d$/.test(code))
    return 'personalization.network'
  if (['model_missing', 'HTTP 404', 'HTTP 400'].includes(code)) return 'personalization.model'
  if (code === 'empty_response') return 'personalization.response'
  return 'personalization.modelError'
}
