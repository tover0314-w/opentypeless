export function historyOutputDetailKey(detail: string | null): string | null {
  if (!detail?.startsWith('Voice output fallback:')) return null
  return detail.includes('TargetChanged')
    ? 'errors.output_target_changed'
    : 'errors.output_fallback_clipboard'
}
