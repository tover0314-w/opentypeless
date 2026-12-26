import { FREE_PLAN } from './constants'

// Use the account's actual counters in meters. These defaults are only for plan descriptions.
export function trialAllowance(locale: string) {
  return {
    minutes: FREE_PLAN.sttMinutes,
    tokens: new Intl.NumberFormat(locale).format(FREE_PLAN.llmTokens),
  }
}

export function formatSpeechTime(seconds: number, locale: string) {
  const parts: string[] = []
  for (const [unit, divisor] of [
    ['hour', 3600],
    ['minute', 60],
    ['second', 1],
  ] as const) {
    const value = Math.floor(seconds / divisor)
    seconds %= divisor
    if (value || (unit === 'second' && !parts.length)) {
      parts.push(
        new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(value),
      )
    }
  }
  return parts.join(' ')
}
