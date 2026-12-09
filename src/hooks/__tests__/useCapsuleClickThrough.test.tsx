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

describe('capsule cursor polling', () => {
  const stubHitTest = () => {
    const previous = Object.getOwnPropertyDescriptor(document, 'elementFromPoint')
    Object.defineProperty(document, 'elementFromPoint', {
      configurable: true,
      value: vi.fn().mockReturnValue(null),
    })
    return () => {
      if (previous) Object.defineProperty(document, 'elementFromPoint', previous)
      else Reflect.deleteProperty(document, 'elementFromPoint')
    }
  }

  it('does not poll the cursor while the idle capsule has nothing to click', async () => {
    vi.useFakeTimers()
    const restoreHitTest = stubHitTest()
    renderHook(() => useCapsuleClickThrough({ current: document.createElement('div') }))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })

    expect(native.cursorPosition).not.toHaveBeenCalled()
    expect(native.outerPosition).not.toHaveBeenCalled()
    expect(native.scaleFactor).not.toHaveBeenCalled()
    expect(native.invoke).toHaveBeenCalledTimes(1)
    expect(native.invoke).toHaveBeenCalledWith('set_capsule_click_through', { ignore: true })
    restoreHitTest()
  })

  it('polls only while an idle alert is shown', async () => {
    vi.useFakeTimers()
    const restoreHitTest = stubHitTest()
    useCapsuleAlertStore.getState().show('update_available')
    renderHook(() => useCapsuleClickThrough({ current: document.createElement('div') }))

    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(native.cursorPosition.mock.calls.length).toBeGreaterThanOrEqual(3)

    act(() => useCapsuleAlertStore.getState().dismiss())
    const polls = native.cursorPosition.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    expect(native.cursorPosition).toHaveBeenCalledTimes(polls)
    expect(native.invoke).toHaveBeenLastCalledWith('set_capsule_click_through', { ignore: true })
    restoreHitTest()
  })

  it('starts polling when recording begins and stops when the capsule returns to idle', async () => {
    vi.useFakeTimers()
    const restoreHitTest = stubHitTest()
    renderHook(() => useCapsuleClickThrough({ current: document.createElement('div') }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000)
    })
    expect(native.cursorPosition).not.toHaveBeenCalled()

    act(() => useAppStore.setState({ pipelineState: 'recording' }))
    await act(async () => {
      await vi.advanceTimersByTimeAsync(300)
    })
    expect(native.cursorPosition.mock.calls.length).toBeGreaterThanOrEqual(3)

    act(() => useAppStore.setState({ pipelineState: 'idle' }))
    const polls = native.cursorPosition.mock.calls.length
    await act(async () => {
      await vi.advanceTimersByTimeAsync(5_000)
    })
    expect(native.cursorPosition).toHaveBeenCalledTimes(polls)
    restoreHitTest()
  })
})
