import { invoke } from '@tauri-apps/api/core'
import { getCurrentWindow } from '@tauri-apps/api/window'
import { useEffect, useRef } from 'react'
import type { CheckoutProduct } from './constants'
import type { AuthState } from '../stores/authStore'

export const UPGRADE_SOURCES = [
  'sidebar_usage',
  'stt_settings',
  'llm_settings',
  'quota_near_limit',
  'stt_quota_blocked',
  'llm_quota_blocked',
  'other',
] as const
export type UpgradeSource = (typeof UPGRADE_SOURCES)[number]
export type QuotaMeter = 'stt' | 'llm' | 'words'
export type QualityAnswer = 'satisfied' | 'recognition' | 'polish' | 'slow' | 'insertion' | 'other'
export interface UpgradeJourney {
  source: UpgradeSource
  id: string
}

type ExperienceEvent = {
  eventName: string
  source?: UpgradeSource
  meter?: QuotaMeter
  remainingBucket?: 'near_limit' | 'under_minute' | 'blocked'
  product?: CheckoutProduct
  intentId?: string
  upgradeJourneyId?: string
  sessionEpoch?: string
  attemptId?: string
  result?: 'opened' | 'failed'
  action?: 'shown' | 'answered'
  answer?: QualityAnswer
}

/** Never awaited by a recording, rendering, navigation or checkout action. */
export function recordExperience(event: ExperienceEvent) {
  try {
    void invoke('record_experience_event', { event }).catch(() => undefined)
  } catch {
    /* optional diagnostics */
  }
}

export function newUpgradeJourney(source: UpgradeSource): UpgradeJourney {
  // Some WebViews do not expose randomUUID in an insecure development origin.
  const bytes = new Uint8Array(16)
  try {
    crypto.getRandomValues(bytes)
  } catch {
    for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256)
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40
  bytes[8] = (bytes[8] & 0x3f) | 0x80
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
  const id = [
    hex.slice(0, 8),
    hex.slice(8, 12),
    hex.slice(12, 16),
    hex.slice(16, 20),
    hex.slice(20),
  ].join('-')
  return { source, id }
}
export function isUpgradeSource(value: unknown): value is UpgradeSource {
  return typeof value === 'string' && UPGRADE_SOURCES.includes(value as UpgradeSource)
}

export function readUpgradeJourney(hash = window.location.hash): UpgradeJourney {
  const params = new URLSearchParams(hash.split('?')[1] ?? '')
  const source = params.get('source')
  const journeyId = params.get('journey')
  return isUpgradeSource(source) &&
    journeyId &&
    /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(journeyId)
    ? { source, id: journeyId }
    : newUpgradeJourney('other')
}
export function upgradeHash(journey: UpgradeJourney): string {
  return (
    '#/upgrade?' + new URLSearchParams({ source: journey.source, journey: journey.id }).toString()
  )
}
export function enterUpgrade(source: UpgradeSource, entryJourney?: UpgradeJourney): string {
  const journey = entryJourney ?? newUpgradeJourney(source)
  recordExperience({ eventName: 'upgrade_entry_clicked', source, upgradeJourneyId: journey.id })
  return upgradeHash(journey)
}

export function claimExperienceHint(
  kind: 'feedback' | 'quota',
  userId: string,
  period = 'once',
): boolean {
  const key = `opentypeless.experience.${kind}:${userId}:${period}`
  try {
    if (localStorage.getItem(key)) return false
    localStorage.setItem(key, '1')
    return true
  } catch {
    return false
  }
}

interface ManagedRun {
  sttManaged: boolean
  llmManaged: boolean
}
type QuotaSnapshot = Pick<
  AuthState,
  | 'user'
  | 'plan'
  | 'quotaModel'
  | 'quotaDataAvailable'
  | 'subscriptionRefreshState'
  | 'sttSecondsUsed'
  | 'sttSecondsLimit'
  | 'llmTokensUsed'
  | 'llmTokensLimit'
  | 'cloudWordsUsed'
  | 'cloudWordsLimit'
>

export function nearFreeQuota(state: QuotaSnapshot, run: ManagedRun): QuotaMeter | null {
  if (
    !state.user ||
    state.plan !== 'free' ||
    state.subscriptionRefreshState !== 'fresh' ||
    state.quotaDataAvailable === false ||
    (!run.sttManaged && !run.llmManaged)
  )
    return null
  const near = (used: number, limit: number, margin = 0) =>
    Number.isFinite(used) &&
    Number.isFinite(limit) &&
    used >= 0 &&
    limit > 0 &&
    (used / limit >= 0.8 || limit - used <= margin)
  if (state.quotaModel === 'cloud_words') {
    return near(state.cloudWordsUsed, state.cloudWordsLimit) ? 'words' : null
  }
  if (run.sttManaged && near(state.sttSecondsUsed, state.sttSecondsLimit, 60)) return 'stt'
  if (run.llmManaged && near(state.llmTokensUsed, state.llmTokensLimit)) return 'llm'
  return null
}

/** Count an exposure only after its element and native window are visible. */
export function useExperienceExposure<T extends HTMLElement>(event: ExperienceEvent | null) {
  const ref = useRef<T>(null)
  const eventKey = event ? JSON.stringify(event) : ''
  const eventRef = useRef(event)
  eventRef.current = event
  useEffect(() => {
    if (!eventKey || !ref.current || typeof IntersectionObserver === 'undefined') return
    let active = true
    let counted = false
    let intersecting = false
    const isHidden = () => document.visibilityState === 'hidden'
    const check = async () => {
      if (!active || counted || !eventRef.current || !intersecting || isHidden()) return
      let visible = false
      try {
        visible = await getCurrentWindow().isVisible()
      } catch {
        return
      }
      if (!active || counted || !eventRef.current || !visible || !intersecting || isHidden()) return
      counted = true
      recordExperience(eventRef.current)
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        intersecting = Boolean(entry?.isIntersecting)
        void check()
      },
      { threshold: 0.3 },
    )
    observer.observe(ref.current)
    const timer = window.setTimeout(() => void check(), 500)
    window.addEventListener('focus', check)
    document.addEventListener('visibilitychange', check)
    return () => {
      active = false
      window.clearTimeout(timer)
      observer.disconnect()
      window.removeEventListener('focus', check)
      document.removeEventListener('visibilitychange', check)
    }
  }, [eventKey])
  return ref
}
