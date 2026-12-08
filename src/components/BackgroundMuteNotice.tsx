import { useEffect, useRef, useState } from 'react'
import { invoke, isTauri } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useTranslation } from 'react-i18next'

export interface BackgroundMuteStatus {
  pendingRecovery: boolean
  canRestore: boolean
  canDiscard: boolean
  error: string | null
}

/** Main-window recovery UI. Query after subscribing so startup events cannot be lost. */
export function BackgroundMuteNotice() {
  const { t } = useTranslation()
  const [status, setStatus] = useState<BackgroundMuteStatus | null>(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)
  const [dismissed, setDismissed] = useState<string | null>(null)
  const revision = useRef(0)
  const resolving = useRef(false)
  const mounted = useRef(false)
  useEffect(() => {
    if (!isTauri()) return
    let active = true
    mounted.current = true
    // Invalidate responses from a previous effect lifetime (including StrictMode replay).
    revision.current++
    let before = revision.current
    let unlisten: (() => void) | undefined
    void listen<BackgroundMuteStatus>('background-audio-mute:status', ({ payload }) => {
      if (!active) return
      revision.current++
      setStatus(payload)
      setFailed(false)
      if (!payload.error) setDismissed(null)
    })
      .then(async (stop) => {
        if (!active) {
          stop()
          return
        }
        unlisten = stop
        before = revision.current
        const initial = await invoke<BackgroundMuteStatus>('get_background_mute_status')
        if (active && before === revision.current) setStatus(initial)
      })
      .catch(() => {
        if (active && before === revision.current)
          setStatus({
            pendingRecovery: false,
            canRestore: false,
            canDiscard: false,
            error: 'worker',
          })
      })
    return () => {
      active = false
      mounted.current = false
      unlisten?.()
    }
  }, [])

  const resolve = async (restore: boolean) => {
    if (resolving.current || !status || (restore ? !status.canRestore : !status.canDiscard)) return
    resolving.current = true
    const before = revision.current
    setBusy(true)
    setFailed(false)
    try {
      const next = await invoke<BackgroundMuteStatus>('resolve_background_mute_recovery', {
        restore,
      })
      if (mounted.current && before === revision.current) {
        revision.current++
        setStatus(next)
      }
    } catch {
      if (mounted.current && before === revision.current) setFailed(true)
    } finally {
      resolving.current = false
      if (mounted.current) setBusy(false)
    }
  }

  if (!status || (!status.pendingRecovery && (!status.error || dismissed === status.error)))
    return null
  return (
    <div
      role="alert"
      className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] max-w-sm rounded-xl border border-border bg-bg-elevated p-4 text-[13px] shadow-lg"
    >
      <p>{t(status.pendingRecovery ? 'generalPane.muteRecovery' : 'generalPane.muteFailure')}</p>
      {status.pendingRecovery ? (
        <div className="mt-2 flex flex-wrap gap-2">
          <button
            type="button"
            className="btn-outline min-h-9 cursor-pointer px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
            disabled={busy || !status.canRestore}
            onClick={() => void resolve(true)}
          >
            {t('generalPane.muteRestore')}
          </button>
          <button
            type="button"
            className="btn-outline min-h-9 cursor-pointer px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
            disabled={busy || !status.canDiscard}
            onClick={() => void resolve(false)}
          >
            {t('generalPane.muteKeep')}
          </button>
        </div>
      ) : (
        <button
          type="button"
          className="btn-outline min-h-9 cursor-pointer px-3 py-1.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-40"
          onClick={() => setDismissed(status.error)}
        >
          {t('generalPane.muteDismiss')}
        </button>
      )}
      {failed && <p className="mt-2 text-error">{t('generalPane.muteRestoreFailed')}</p>}
    </div>
  )
}
