import { act, cleanup, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { invoke } from '@tauri-apps/api/core'
import { listen } from '@tauri-apps/api/event'
import { useCapsulePractice } from '../useCapsulePractice'
import { useAppStore } from '../../stores/appStore'

vi.mock('@tauri-apps/api/core', () => ({ invoke: vi.fn() }))
vi.mock('@tauri-apps/api/event', () => ({ listen: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  useAppStore.setState({
    capsulePracticeSession: null,
    pipelineState: 'idle',
    audioVolume: 0,
  })
})

it('updates the existing capsule from native practice events without transcript access', async () => {
  let receive: (event: { payload: unknown }) => void = () => {}
  const release = vi.fn<() => void>()
  vi.mocked(listen).mockImplementation(async (_event, handler) => {
    receive = handler as typeof receive
    return release
  })
  vi.mocked(invoke).mockResolvedValue(null)
  const { unmount } = renderHook(() => useCapsulePractice())
  await act(async () => {})
  act(() => receive({ payload: { session: 'practice-one', phase: 'recording', level: 0.5 } }))
  expect(useAppStore.getState().capsulePracticeSession).toBe('practice-one')
  expect(useAppStore.getState().pipelineState).toBe('recording')
  expect(useAppStore.getState().audioVolume).toBe(0.5)
  expect(invoke).toHaveBeenCalledExactlyOnceWith('get_capsule_practice')
  act(() => receive({ payload: null }))
  expect(useAppStore.getState().capsulePracticeSession).toBeNull()
  expect(useAppStore.getState().pipelineState).toBe('idle')
  unmount()
  expect(release).toHaveBeenCalledOnce()
})

it('ignores malformed levels and does not reset ordinary dictation on a null event', async () => {
  let receive: (event: { payload: unknown }) => void = () => {}
  vi.mocked(listen).mockImplementation(async (_event, handler) => {
    receive = handler as typeof receive
    return vi.fn<() => void>()
  })
  vi.mocked(invoke).mockResolvedValue(null)
  useAppStore.setState({ pipelineState: 'recording', audioVolume: 0.3 })
  renderHook(() => useCapsulePractice())
  await act(async () => {})
  act(() => receive({ payload: { session: 'invalid', phase: 'recording', level: Number.NaN } }))
  act(() => receive({ payload: null }))
  expect(useAppStore.getState().pipelineState).toBe('recording')
  expect(useAppStore.getState().audioVolume).toBe(0.3)
})
