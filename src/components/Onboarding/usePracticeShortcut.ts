import { useEffect, useRef, useState } from 'react'
import { Channel, invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import type { HotkeyStatus, PracticeOptions } from '../../lib/tauri'

export function usePracticeShortcut(
  mode: PracticeOptions['mode'],
  onEdge: (pressed: boolean) => void,
  onBlur?: () => void,
  shortcutIdentity?: string | null,
  retry = 0,
  enabled = true,
) {
  const [status, setStatus] = useState<'pending' | 'ready' | 'error'>('pending')
  const callback = useRef(onEdge)
  callback.current = onEdge
  const blurCallback = useRef(onBlur)
  blurCallback.current = onBlur

  useEffect(() => {
    if (!enabled) {
      setStatus('pending')
      return
    }
    let leaseId = ''
    let active = true
    let ready = false
    let focused = true
    let failed = false
    let generation = 0
    const unregister = (identity = leaseId) => {
      if (!identity) return
      void invoke('unregister_practice_shortcut', { leaseId: identity }).catch(() => {})
    }
    let channel: Channel<unknown>
    try {
      channel = new Channel<unknown>()
    } catch {
      return
    }
    channel.onmessage = (payload) => {
      if (
        active &&
        ready &&
        payload !== null &&
        typeof payload === 'object' &&
        'leaseId' in payload &&
        payload.leaseId === leaseId &&
        'pressed' in payload &&
        typeof payload.pressed === 'boolean'
      ) {
        callback.current(payload.pressed)
      }
    }
    const register = () => {
      if (!active) return
      const registration = ++generation
      const identity = crypto.randomUUID()
      leaseId = identity
      ready = false
      failed = false
      setStatus('pending')
      const prepare = async () => {
        const role = mode === 'dictate' ? 'dictation' : mode === 'translate' ? 'translate' : 'ask'
        const isInstalled = async () => {
          const status = await invoke<HotkeyStatus>('get_hotkey_status')
          return status?.roles?.some((entry) => entry.role === role && entry.state === 'installed')
        }
        const registered = await isInstalled()
        if (!active || generation !== registration) return
        if (!registered) {
          await invoke('resume_hotkey').catch(() => {})
          if (!active || generation !== registration) return
          if (!(await isInstalled())) throw new Error('Practice shortcut is unavailable')
        }
        if (!active || generation !== registration) return
        await invoke('register_practice_shortcut', { leaseId: identity, mode, channel })
      }
      void prepare()
        .then(() => {
          if (active && generation === registration) {
            ready = true
            setStatus('ready')
          } else unregister(identity)
        })
        .catch(() => {
          if (active && generation === registration) {
            failed = true
            setStatus('error')
          }
        })
    }
    const focus = () => {
      focused = true
      register()
    }
    const blur = () => {
      focused = false
      generation += 1
      ready = false
      unregister()
      blurCallback.current?.()
    }
    const recovered = listen('hotkey:registration-recovered', () => {
      if (focused && failed) register()
    }).catch(() => undefined)
    window.addEventListener('focus', focus)
    window.addEventListener('blur', blur)
    register()
    return () => {
      active = false
      ready = false
      window.removeEventListener('focus', focus)
      window.removeEventListener('blur', blur)
      unregister()
      void recovered.then((unlisten) => unlisten?.())
    }
  }, [mode, shortcutIdentity, retry, enabled])
  return status
}
