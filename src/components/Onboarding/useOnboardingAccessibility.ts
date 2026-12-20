import { useEffect, useRef, useState } from 'react'
import {
  checkAccessibilityPermission,
  requestAccessibilityPermission,
  resumeHotkey,
  waitForAccessibilityPermission,
} from '../../lib/tauri'

export function useOnboardingAccessibility(
  required: boolean,
  { recoverShortcut = true }: { recoverShortcut?: boolean } = {},
) {
  const [accessibilityTrusted, setAccessibilityTrusted] = useState<boolean | null>(null)
  const [requestFailed, setRequestFailed] = useState(false)
  const [shortcutFailed, setShortcutFailed] = useState<boolean | null>(null)
  const [requesting, setRequesting] = useState(false)
  const pendingRequest = useRef(false)
  const shortcutReady = useRef(false)
  const requestGeneration = useRef(0)

  useEffect(() => {
    if (!required) {
      setAccessibilityTrusted(true)
      return
    }
    let active = true
    shortcutReady.current = false
    setShortcutFailed(null)
    setAccessibilityTrusted(null)
    let checking = false
    const check = async () => {
      if (pendingRequest.current || checking) return
      checking = true
      try {
        const trusted = (await checkAccessibilityPermission()) === true
        if (!active || pendingRequest.current) return
        setAccessibilityTrusted(trusted)
        setRequestFailed(false)
        if (!trusted) {
          shortcutReady.current = false
          setShortcutFailed(null)
        }
        if (trusted && recoverShortcut && !shortcutReady.current) {
          const failed = await resumeHotkey().then(
            () => false,
            () => true,
          )
          if (active && !pendingRequest.current) {
            shortcutReady.current = !failed
            setShortcutFailed(failed)
          }
        }
      } catch {
        if (active && !pendingRequest.current) {
          setAccessibilityTrusted(false)
          setRequestFailed(true)
        }
      } finally {
        checking = false
      }
    }
    void check()
    window.addEventListener('focus', check)
    return () => {
      active = false
      window.removeEventListener('focus', check)
    }
  }, [required, recoverShortcut])

  const handleAccessibility = async () => {
    if (!required || pendingRequest.current) return
    const generation = requestGeneration.current
    pendingRequest.current = true
    setRequesting(true)
    setRequestFailed(false)
    try {
      let trusted = await checkAccessibilityPermission()
      if (generation !== requestGeneration.current) return
      if (trusted !== true) {
        await requestAccessibilityPermission()
        if (generation !== requestGeneration.current) return
        trusted = await waitForAccessibilityPermission()
      }
      if (generation !== requestGeneration.current) return
      if (typeof trusted !== 'boolean') throw new Error('Invalid permission response')
      setAccessibilityTrusted(trusted)
      if (trusted && recoverShortcut) {
        const failed = await resumeHotkey().then(
          () => false,
          () => true,
        )
        if (generation === requestGeneration.current) {
          shortcutReady.current = !failed
          setShortcutFailed(failed)
        }
      }
    } catch {
      if (generation === requestGeneration.current) setRequestFailed(true)
    } finally {
      if (generation === requestGeneration.current) {
        pendingRequest.current = false
        setRequesting(false)
      }
    }
  }
  useEffect(() => {
    setRequesting(false)
    return () => {
      requestGeneration.current += 1
      pendingRequest.current = false
    }
  }, [required])

  return { accessibilityTrusted, requestFailed, shortcutFailed, requesting, handleAccessibility }
}
