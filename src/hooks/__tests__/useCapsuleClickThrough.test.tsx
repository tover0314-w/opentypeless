import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCapsuleClickThrough } from '../useCapsuleClickThrough'
import { useAppStore } from '../../stores/appStore'
import { useCapsuleAlertStore } from '../../stores/capsuleAlertStore'

const native = vi.hoisted(() => ({
  invoke: vi.fn().mockResolvedValue(true),
  setCursorIcon: vi.fn().mockResolvedValue(undefined),
  outerPosition: vi.fn().mockResolvedValue({ x: 0, y: 0 }),
  scaleFactor: vi.fn().mockResolvedValue(1),
  cursorPosition: vi.fn().mockResolvedValue({ x: 20, y: 20 }),
}))

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => native,
  cursorPosition: native.cursorPosition,
}))

vi.mock('@tauri-apps/api/core', () => ({ invoke: native.invoke }))

beforeEach(() => {
  native.setCursorIcon.mockReset().mockResolvedValue(undefined)
  native.invoke.mockReset().mockResolvedValue(true)
  native.cursorPosition.mockReset().mockResolvedValue({ x: 20, y: 20 })
  native.outerPosition.mockReset().mockResolvedValue({ x: 0, y: 0 })
  native.scaleFactor.mockReset().mockResolvedValue(1)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.useRealTimers()
  useAppStore.setState(useAppStore.getInitialState())
  useCapsuleAlertStore.getState().dismiss()
})

describe('capsule idle cursor polling', () => {
  let hit: ReturnType<typeof vi.fn>
  let restoreHitTest: () => void

  beforeEach(() => {
    vi.useFakeTimers()
    hit = vi.fn().mockReturnValue(null)
    const previous = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: hit })
    restoreHitTest = () => {
      if (previous) Object.defineProperty(document, 'elementFromPoint', previous)
      else Reflect.deleteProperty(document, 'elementFromPoint')
    }
  })

  afterEach(() => restoreHitTest())

  function renderClickThrough(root = document.createElement('div')) {
    const rootRef = { current: root }
    return renderHook(() => useCapsuleClickThrough(rootRef))
  }

  function expectNoCoordinateQueries() {
    expect(native.cursorPosition).not.toHaveBeenCalled()
    expect(native.outerPosition).not.toHaveBeenCalled()
    expect(native.scaleFactor).not.toHaveBeenCalled()
  }

  it.each([false, true])(
    'settles idle click-through once without querying coordinates (auto hide: %s)',
    async (autoHide) => {
      useAppStore.setState((state) => ({
        config: { ...state.config, capsule_auto_hide: autoHide },
      }))
      renderClickThrough()

      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000)
      })

      expectNoCoordinateQueries()
      expect(native.invoke).toHaveBeenCalledTimes(1)
      expect(native.invoke).toHaveBeenCalledWith('set_capsule_click_through', { ignore: true })
      expect(native.setCursorIcon).toHaveBeenCalledWith('default')
      expect(vi.getTimerCount()).toBe(0)
    },
  )

  it('retries rejected and failed idle click-through, then stops after native acceptance', async () => {
    native.invoke.mockResolvedValueOnce(false).mockRejectedValueOnce(new Error('window not ready'))
    renderClickThrough()

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })

    expect(native.invoke).toHaveBeenCalledTimes(3)
    expect(native.invoke.mock.calls.every(([, args]) => args.ignore === true)).toBe(true)
    expectNoCoordinateQueries()
    expect(vi.getTimerCount()).toBe(0)
  })

  it.each(['update_available', 'ready'] as const)(
    'keeps an idle %s alert interactive and stops polling when it closes',
    async (kind) => {
      const root = document.createElement('div')
      const alertButton = document.createElement('button')
      root.append(alertButton)
      hit.mockReturnValue(alertButton)
      renderClickThrough(root)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(1_000)
      })
      expectNoCoordinateQueries()

      act(() => useCapsuleAlertStore.getState().show(kind))
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300)
      })
      expect(native.cursorPosition.mock.calls.length).toBeGreaterThanOrEqual(3)
      expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: false })

      act(() => useCapsuleAlertStore.getState().dismiss())
      const polls = native.cursorPosition.mock.calls.length
      await act(async () => {
        await vi.advanceTimersByTimeAsync(5_000)
      })
      expect(native.cursorPosition).toHaveBeenCalledTimes(polls)
      expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
      expect(vi.getTimerCount()).toBe(0)
    },
  )

  it('resumes for recording and restores the default cursor when recording ends', async () => {
    const root = document.createElement('div')
    const button = document.createElement('button')
    button.className = 'capsule-round-button'
    root.append(button)
    hit.mockReturnValue(button)
    renderClickThrough(root)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expectNoCoordinateQueries()

    act(() => useAppStore.setState({ pipelineState: 'recording' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(native.cursorPosition.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(native.setCursorIcon).toHaveBeenLastCalledWith('hand')

    act(() => useAppStore.setState({ pipelineState: 'idle' }))
    const polls = native.cursorPosition.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    expect(native.cursorPosition).toHaveBeenCalledTimes(polls)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
    expect(native.setCursorIcon).toHaveBeenLastCalledWith('default')
    expect(vi.getTimerCount()).toBe(0)
  })

  it('keeps error content interactive until the error is cleared', async () => {
    const root = document.createElement('div')
    const errorContent = document.createElement('div')
    root.append(errorContent)
    hit.mockReturnValue(errorContent)
    useAppStore.setState({ pipelineError: 'microphone_permission_denied' })
    renderClickThrough(root)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(native.cursorPosition.mock.calls.length).toBeGreaterThanOrEqual(3)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: false })

    act(() => useAppStore.setState({ pipelineError: null }))
    const polls = native.cursorPosition.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(native.cursorPosition).toHaveBeenCalledTimes(polls)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
  })

  it('keeps the whole translation menu interactive without polling, then settles on close', async () => {
    useAppStore.setState({ translationTargetMenuOpen: true })
    renderClickThrough()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expectNoCoordinateQueries()
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: false })

    act(() => useAppStore.setState({ translationTargetMenuOpen: false }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expectNoCoordinateQueries()
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
    expect(vi.getTimerCount()).toBe(0)
  })

  it('cancels an idle retry on unmount', async () => {
    native.invoke.mockResolvedValue(false)
    const { unmount } = renderClickThrough()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(native.invoke).toHaveBeenCalledTimes(1)
    unmount()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(native.invoke).toHaveBeenCalledTimes(1)
    expect(vi.getTimerCount()).toBe(0)
  })

  it('does not change the cursor or restart polling after an in-flight query fails on unmount', async () => {
    let rejectQuery!: (reason: Error) => void
    native.cursorPosition.mockImplementationOnce(
      () => new Promise((_, reject) => (rejectQuery = reject)),
    )
    useAppStore.setState({ pipelineState: 'recording' })
    const { unmount } = renderClickThrough()
    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    unmount()
    const cursorChanges = native.setCursorIcon.mock.calls.length
    await act(async () => {
      rejectQuery(new Error('window closed'))
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(native.setCursorIcon).toHaveBeenCalledTimes(cursorChanges)
    expect(native.invoke).not.toHaveBeenCalled()
    expect(vi.getTimerCount()).toBe(0)
  })
})

describe('capsule native cursor feedback', () => {
  it('shows a hand over either action icon and resets outside content', async () => {
    vi.useFakeTimers()
    useAppStore.setState({ pipelineState: 'recording' })
    const root = document.createElement('div')
    const button = document.createElement('button')
    button.className = 'capsule-round-button'
    const icon = document.createElement('svg')
    button.append(icon)
    root.append(button)
    document.body.append(root)
    const hit = vi.fn().mockReturnValue(icon)
    const previousHitTest = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', { configurable: true, value: hit })
    const { unmount } = renderHook(() => useCapsuleClickThrough({ current: root }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(native.setCursorIcon).toHaveBeenCalledWith('hand')
    expect(native.invoke).toHaveBeenCalledWith('set_capsule_click_through', { ignore: false })
    hit.mockReturnValue(root)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(native.setCursorIcon).toHaveBeenLastCalledWith('default')
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
    hit.mockReturnValue(icon)
    native.setCursorIcon.mockRejectedValueOnce(new Error('temporary cursor failure'))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(200)
    })
    expect(native.setCursorIcon.mock.calls.filter(([icon]) => icon === 'hand')).toHaveLength(3)
    unmount()
    expect(native.setCursorIcon).toHaveBeenLastCalledWith('default')
    root.remove()
    if (previousHitTest) Object.defineProperty(document, 'elementFromPoint', previousHitTest)
    else Reflect.deleteProperty(document, 'elementFromPoint')
  })

  it('retries click-through until the native window accepts it', async () => {
    vi.useFakeTimers()
    native.cursorPosition.mockResolvedValue({ x: -1, y: -1 })
    native.invoke.mockResolvedValueOnce(false)
    const root = document.createElement('div')
    renderHook(() => useCapsuleClickThrough({ current: root }))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(0)
    })
    expect(native.invoke).toHaveBeenCalledTimes(1)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(native.invoke).toHaveBeenCalledTimes(2)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
  })
})
