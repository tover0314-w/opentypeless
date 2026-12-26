import { describe, expect, it } from 'vitest'
import { formatSpeechTime } from '../cloud-allowance'

describe('speech meter precision', () => {
  it.each([
    [0, '0 sec'],
    [1, '1 sec'],
    [899, '14 min 59 sec'],
    [900, '15 min'],
    [3601, '1 hr 1 sec'],
    [3661, '1 hr 1 min 1 sec'],
    [36000, '10 hr'],
  ] as const)('formats %i seconds without rounding', (seconds, expected) => {
    expect(formatSpeechTime(seconds, 'en')).toBe(expected)
  })
})
