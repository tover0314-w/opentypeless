import { describe, expect, it } from 'vitest'
import { historyOutputDetailKey } from '../historyOutputDetail'

describe('history output fallback detail', () => {
  it('maps target fallback to a localized message instead of debug text', () => {
    expect(historyOutputDetailKey('Voice output fallback: Some(TargetChanged)')).toBe(
      'errors.output_target_changed',
    )
  })

  it('does not expose internal option or enum values', () => {
    expect(historyOutputDetailKey('Voice output fallback: Some(FocusRestoreFailed)')).toBe(
      'errors.output_fallback_clipboard',
    )
    expect(historyOutputDetailKey('Voice output fallback: None')).toBe(
      'errors.output_fallback_clipboard',
    )
    expect(historyOutputDetailKey(null)).toBeNull()
    expect(historyOutputDetailKey('network unavailable')).toBeNull()
  })
})
