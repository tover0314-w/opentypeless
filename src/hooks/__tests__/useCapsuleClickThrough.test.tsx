import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { useCapsuleClickThrough } from '../useCapsuleClickThrough'
import { useAppStore } from '../../stores/appStore'

const native = vi.hoisted(() => ({
  setIgnoreCursorEvents: vi.fn().mockResolvedValue(undefined),
  setCursorIcon: vi.fn().mockResolvedValue(undefined),
  outerPosition: vi.fn().mockResolvedValue({ x: 0, y: 0 }),
  scaleFactor: vi.fn().mockResolvedValue(1),
  cursorPosition: vi.fn().mockResolvedValue({ x: 20, y: 20 }),
}))

vi.mock('@tauri-apps/api/window', () => ({
  getCurrentWindow: () => native,
  cursorPosition: native.cursorPosition,
}))

beforeEach(() => {
  native.setCursorIcon.mockReset().mockResolvedValue(undefined)
  native.setIgnoreCursorEvents.mockReset().mockResolvedValue(undefined)
})

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
  vi.clearAllMocks()
  vi.useRealTimers()
  useAppStore.setState(useAppStore.getInitialState())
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
    expect(native.setIgnoreCursorEvents).toHaveBeenCalledWith(false)
    hit.mockReturnValue(root)
    await act(async () => {
      await vi.advanceTimersByTimeAsync(100)
    })
    expect(native.setCursorIcon).toHaveBeenLastCalledWith('default')
    expect(native.setIgnoreCursorEvents).toHaveBeenLastCalledWith(true)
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
})
