import { useEffect } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useAppStore } from '../stores/appStore'

export function useCapsulePractice() {
  useEffect(() => {
    let mounted = true
    let owned = false
    let unlisten: (() => void) | undefined
    const apply = (snapshot: unknown) => {
      if (!mounted) return
      const state = useAppStore.getState()
      if (snapshot === null) {
        if (owned) {
          owned = false
          state.setCapsulePracticeSession(null)
          state.setPipelineState('idle')
          state.setAudioVolume(0)
        }
        return
      }
      if (!snapshot || typeof snapshot !== 'object') return
      const { session, phase, level } = snapshot as Record<string, unknown>
      if (
        typeof session !== 'string' ||
        !session.trim() ||
        typeof phase !== 'string' ||
        !['preparing', 'recording', 'transcribing', 'polishing'].includes(phase) ||
        typeof level !== 'number' ||
        !Number.isFinite(level) ||
        level < 0 ||
        level > 1
      )
        return
      owned = true
      state.setCapsulePracticeSession(session)
      state.setPipelineState(phase as 'preparing' | 'recording' | 'transcribing' | 'polishing')
      state.setActiveVoiceMode('dictate')
      state.setRecordingStyle('handsFree')
      state.setAudioVolume(level)
    }
    void listen<unknown>('practice:capsule', (event) => apply(event.payload))
      .then((release) => {
        if (!mounted) release()
        else {
          unlisten = release
          void invoke('get_capsule_practice')
            .then(apply)
            .catch(() => {})
        }
      })
      .catch(() => {})
    return () => {
      mounted = false
      unlisten?.()
    }
  }, [])
}
