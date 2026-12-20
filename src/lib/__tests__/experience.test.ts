import { describe, expect, it, vi } from 'vitest'
import { invoke } from '@tauri-apps/api/core'
import { enterUpgrade, nearFreeQuota, newUpgradeJourney, readUpgradeJourney } from '../experience'
import type { AuthState } from '../../stores/authStore'

vi.mock('@tauri-apps/api/core', () => ({
  invoke: vi.fn().mockRejectedValue(new Error('diagnostics offline')),
}))

const account = {
  user: { id: 'synthetic', email: 'test@example.test', name: 'Test', emailVerified: true },
  plan: 'free',
  quotaDataAvailable: true,
  quotaModel: 'legacy_dual_meter',
  subscriptionRefreshState: 'fresh',
  sttSecondsUsed: 720,
  sttSecondsLimit: 900,
  llmTokensUsed: 1000,
  llmTokensLimit: 100000,
  cloudWordsUsed: 0,
  cloudWordsLimit: 0,
} satisfies Pick<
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

describe('managed cloud conversion hints', () => {
  it('warns only for a fresh, actually used managed meter and a free plan', () => {
    expect(nearFreeQuota(account, { sttManaged: true, llmManaged: false })).toBe('stt')
    expect(
      nearFreeQuota({ ...account, sttSecondsUsed: 719 }, { sttManaged: true, llmManaged: true }),
    ).toBeNull()
    expect(nearFreeQuota(account, { sttManaged: false, llmManaged: true })).toBeNull()
    expect(
      nearFreeQuota({ ...account, llmTokensUsed: 80000 }, { sttManaged: false, llmManaged: true }),
    ).toBe('llm')
    expect(
      nearFreeQuota({ ...account, plan: 'pro' }, { sttManaged: true, llmManaged: true }),
    ).toBeNull()
    expect(
      nearFreeQuota(
        { ...account, subscriptionRefreshState: 'stale' },
        { sttManaged: true, llmManaged: true },
      ),
    ).toBeNull()
    expect(
      nearFreeQuota(
        { ...account, quotaDataAvailable: false },
        { sttManaged: true, llmManaged: true },
      ),
    ).toBeNull()
    expect(nearFreeQuota(account, { sttManaged: false, llmManaged: false })).toBeNull()
    expect(
      nearFreeQuota({ ...account, user: null }, { sttManaged: true, llmManaged: true }),
    ).toBeNull()
  })
  it('uses the actual unified meter when applicable', () => {
    expect(
      nearFreeQuota(
        { ...account, quotaModel: 'cloud_words', cloudWordsUsed: 800, cloudWordsLimit: 1000 },
        { sttManaged: true, llmManaged: false },
      ),
    ).toBe('words')
  })
  it('preserves the same exposure journey and opens an upgrade even when diagnostics fail', () => {
    const journey = newUpgradeJourney('quota_near_limit')
    const hash = enterUpgrade('quota_near_limit', journey)
    expect(readUpgradeJourney(hash)).toEqual(journey)
    expect(invoke).toHaveBeenCalledWith('record_experience_event', {
      event: {
        eventName: 'upgrade_entry_clicked',
        source: 'quota_near_limit',
        upgradeJourneyId: journey.id,
      },
    })
  })
})
