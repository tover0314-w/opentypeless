import { useEffect, type RefObject } from 'react'
import { invoke } from '@tauri-apps/api/core'
import { useAppStore } from '../stores/appStore'
import { useCapsuleAlertStore } from '../stores/capsuleAlertStore'

const POLL_MS = 100

export function useCapsuleClickThrough(rootRef: RefObject<HTMLElement | null>) {
  const idle = useAppStore((s) => s.pipelineState === 'idle' && s.pipelineError === null)
  const menuOpen = useAppStore((s) => s.translationTargetMenuOpen)
  // While idle, an alert bubble is the only content that can take a click.
  const alertShown = useCapsuleAlertStore((s) => s.alert !== null)
  const interactive = !idle || alertShown

  useEffect(() => {
    let cancelled = false
    let timer: number | undefined
    let ignoring: boolean | null = null
    let cursorIcon: 'hand' | 'default' | null = null
    let resetCursor: (() => void) | undefined

    import('@tauri-apps/api/window')
      .then(({ getCurrentWindow, cursorPosition }) => {
        if (cancelled) return
        const win = getCurrentWindow()
        const setCursor = async (icon: 'hand' | 'default') => {
          if (cursorIcon === icon) return
          try {
            await win.setCursorIcon(icon)
            if (!cancelled) cursorIcon = icon
          } catch {
            if (!cancelled) cursorIcon = null
          }
        }
        resetCursor = () => {
          void win.setCursorIcon('default').catch(() => {})
        }
        const setIgnore = async (ignore: boolean) => {
          if (cancelled || ignoring === ignore) return
          try {
            const applied = await invoke<boolean>('set_capsule_click_through', { ignore })
            if (!cancelled) ignoring = applied ? ignore : null
          } catch {
            if (!cancelled) ignoring = null
          }
        }
        // Menus close on an outside click, so the whole panel must stay interactive.
        if (menuOpen) {
          void setIgnore(false)
          return
        }

        // Idle with no alert: the idle bar is decoration only, so the whole window
        // stays click-through. Apply that once (retrying until the native window
        // accepts it) instead of polling the cursor. Each poll costs three IPC round
        // trips, and running it forever kept the hidden capsule webview awake.
        if (!interactive) {
          const settle = async () => {
            await setIgnore(true)
            if (cancelled) return
            await setCursor('default')
            if (!cancelled && ignoring !== true) timer = window.setTimeout(settle, POLL_MS)
          }
          void settle()
          return
        }

        const tick = async () => {
          try {
            const [cursor, position, scale] = await Promise.all([
              cursorPosition(),
              win.outerPosition(),
              win.scaleFactor(),
            ])
            if (cancelled) return
            const x = (cursor.x - position.x) / scale
            const y = (cursor.y - position.y) / scale
            const inside = x >= 0 && y >= 0 && x < window.innerWidth && y < window.innerHeight
            const target = inside ? document.elementFromPoint(x, y) : null
            const root = rootRef.current
            const overContent = Boolean(target && root && target !== root && root.contains(target))
            // The idle bar is decoration only: never let it catch a click.
            const overIdleBar = Boolean(idle && target?.closest('[data-capsule-view="idle"]'))
            const overAction = Boolean(
              overContent && !overIdleBar && target?.closest('.capsule-round-button'),
            )
            await setIgnore(!overContent || overIdleBar)
            if (cancelled) return
            await setCursor(overAction ? 'hand' : 'default')
          } catch {
            await setCursor('default')
            /* cursor APIs are unavailable on this platform; keep the window interactive */
            await setIgnore(false)
            return
          }
          if (!cancelled) timer = window.setTimeout(tick, POLL_MS)
        }
        void tick()
      })
      .catch(() => {})

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
      resetCursor?.()
    }
  }, [idle, interactive, menuOpen, rootRef])
}
