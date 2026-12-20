import { useEffect } from 'react'
import { listen, emitTo } from '@tauri-apps/api/event'
import { invoke } from '@tauri-apps/api/core'
import { captureCloudSessionOwner } from '../lib/cloud-session'
import {
  claimExperienceHint,
  nearFreeQuota,
  recordExperience,
  type QuotaMeter,
} from '../lib/experience'
import { useAuthStore } from '../stores/authStore'
import { useAppStore } from '../stores/appStore'
import { useCapsuleAlertStore } from '../stores/capsuleAlertStore'
import { capsuleErrorKeyFromPayload, type PipelineErrorPayload } from '../lib/capsuleError'

interface VoiceSuccess {
  attemptId: string
  sessionEpoch: string
  sttManaged: boolean
  llmManaged: boolean
}
type Hint =
  | { kind: 'quota_near_limit'; meter: QuotaMeter; remaining: number }
  | { kind: 'first_use_feedback'; attemptId: string; sessionEpoch: string }
import { useQuotaUpgrade, type BlockedSource } from '../stores/quotaUpgradeStore'

/** Main window owns the verified subscription snapshot; the capsule never refetches auth. */
export function useExperienceMain(ready: boolean) {
  const userId = useAuthStore((s) => s.user?.id)
  const authLoading = useAuthStore((s) => s.loading)
  useEffect(() => {
    if (ready && userId && !authLoading) recordExperience({ eventName: 'desktop_session_ready' })
  }, [ready, userId, authLoading])

  useEffect(() => {
    if (!ready) return
    let active = true
    const unsubscribers: Array<() => void> = []
    const register = <T>(name: string, handler: (payload: T) => void) => {
      void listen<T>(name, (event) => {
        if (active) handler(event.payload)
      })
        .then((unlisten) => {
          if (active) unsubscribers.push(unlisten)
          else unlisten()
        })
        .catch(() => undefined)
    }
    register<unknown>('pipeline:state', (state) => {
      if (state === 'preparing' || state === 'recording' || state === 'ask_recording') {
        void emitTo('capsule', 'experience:quota-blocked', null).catch(() => undefined)
      }
    })
    const onQuotaError = (payload: PipelineErrorPayload) => {
      const key = capsuleErrorKeyFromPayload(payload)
      const auth = useAuthStore.getState()
      const config = useAppStore.getState().config
      if (!auth.user || auth.plan !== 'free' || auth.subscriptionRefreshState === 'unavailable')
        return
      const source =
        key === 'stt_quota_exceeded' && config.stt_provider === 'cloud'
          ? 'stt_quota_blocked'
          : key === 'llm_quota_exceeded' && config.polish_enabled && config.llm_provider === 'cloud'
            ? 'llm_quota_blocked'
            : null
      if (source) void emitTo('capsule', 'experience:quota-blocked', source).catch(() => undefined)
    }
    register('pipeline:error', onQuotaError)
    register('pipeline:warning', onQuotaError)
    register<VoiceSuccess>('experience:voice-success', (run) => {
      void (async () => {
        const initial = useAuthStore.getState()
        if (!initial.user) return
        const stillOwned = captureCloudSessionOwner()
        const snapshot = await invoke<{ sessionEpoch: string }>('get_cloud_session_snapshot')
        if (!active || !stillOwned() || snapshot.sessionEpoch !== run.sessionEpoch) return
        // Feedback appears promptly; the already-existing quota refresh is asynchronous.
        const current = useAuthStore.getState()
        const enabled = await invoke<boolean>('experience_diagnostics_enabled').catch(() => false)
        if (
          enabled &&
          active &&
          stillOwned() &&
          current.user?.id === initial.user.id &&
          !nearFreeQuota(current, run) &&
          claimExperienceHint('feedback', initial.user.id)
        ) {
          await emitTo('capsule', 'experience:hint', {
            kind: 'first_use_feedback',
            attemptId: run.attemptId,
            sessionEpoch: run.sessionEpoch,
          } satisfies Hint)
        }
        if (initial.plan !== 'free') return
        // Existing idle subscription refresh shares this in-flight promise.
        await initial.refreshSubscription()
        const auth = useAuthStore.getState()
        if (
          !active ||
          !stillOwned() ||
          auth.user?.id !== initial.user.id ||
          useAppStore.getState().pipelineState !== 'idle'
        )
          return
        const meter = nearFreeQuota(auth, run)
        const period = auth.cloudWordsResetAt ?? auth.displayWordsResetAt ?? 'free'
        if (meter && claimExperienceHint('quota', auth.user.id, period)) {
          const remaining = Math.max(
            0,
            meter === 'stt'
              ? auth.sttSecondsLimit - auth.sttSecondsUsed
              : meter === 'llm'
                ? auth.llmTokensLimit - auth.llmTokensUsed
                : auth.cloudWordsLimit - auth.cloudWordsUsed,
          )
          await emitTo('capsule', 'experience:hint', {
            kind: 'quota_near_limit',
            meter,
            remaining,
          } satisfies Hint)
        }
      })().catch(() => undefined)
    })
    return () => {
      active = false
      unsubscribers.forEach((unlisten) => unlisten())
    }
  }, [ready])
}

export function useExperienceCapsule(ready: boolean) {
  useEffect(() => {
    if (!ready) return
    let active = true
    const unsubscribers: Array<() => void> = []
    const register = <T>(name: string, handler: (payload: T) => void) => {
      void listen<T>(name, (event) => {
        if (active) handler(event.payload)
      })
        .then((unlisten) => {
          if (active) unsubscribers.push(unlisten)
          else unlisten()
        })
        .catch(() => undefined)
    }
    register<BlockedSource | null>('experience:quota-blocked', (source) => {
      useQuotaUpgrade.setState({ source })
    })
    register<Hint>('experience:hint', (hint) => {
      const state = useAppStore.getState()
      const alerts = useCapsuleAlertStore.getState()
      if (
        state.pipelineState !== 'idle' ||
        state.pipelineError ||
        alerts.queue.some((alert) => alert.kind === 'copy_last_transcript')
      )
        return
      if (hint.kind === 'quota_near_limit') {
        alerts.dismiss('first_use_feedback')
        alerts.show(hint.kind, hint.meter, undefined, hint.remaining)
      } else alerts.show(hint.kind, hint.attemptId, undefined, undefined, hint.sessionEpoch)
    })
    register<string>('pipeline:state', (state) => {
      if (state !== 'preparing' && state !== 'recording' && state !== 'ask_recording') return
      useQuotaUpgrade.setState({ source: null })
      useCapsuleAlertStore.getState().dismiss('quota_near_limit')
      useCapsuleAlertStore.getState().dismiss('first_use_feedback')
    })
    return () => {
      active = false
      unsubscribers.forEach((unlisten) => unlisten())
    }
  }, [ready])
}
