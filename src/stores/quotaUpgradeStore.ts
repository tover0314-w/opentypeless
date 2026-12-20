import { create } from 'zustand'
import type { UpgradeSource } from '../lib/experience'

export type BlockedSource = Extract<UpgradeSource, 'stt_quota_blocked' | 'llm_quota_blocked'>
export const useQuotaUpgrade = create<{ source: BlockedSource | null }>(() => ({ source: null }))
