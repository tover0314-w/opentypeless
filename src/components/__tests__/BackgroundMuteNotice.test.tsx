import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { BackgroundMuteNotice, type BackgroundMuteStatus } from '../BackgroundMuteNotice'

const api = vi.hoisted(() => ({
  invoke: vi.fn(),
  listen: vi.fn(),
  isTauri: vi.fn(),
  stop: vi.fn(),
}))
vi.mock('@tauri-apps/api/core', () => ({ invoke: api.invoke, isTauri: api.isTauri }))
vi.mock('@tauri-apps/api/event', () => ({ listen: api.listen }))
vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
const clear: BackgroundMuteStatus = {
  pendingRecovery: false,
  canRestore: false,
  canDiscard: true,
  error: null,
}
const pending: BackgroundMuteStatus = { ...clear, pendingRecovery: true, canRestore: true }
let emit: (event: { payload: BackgroundMuteStatus }) => void
beforeEach(() => {
  vi.resetAllMocks()
  api.isTauri.mockReturnValue(true)
  api.invoke.mockResolvedValue(clear)
  api.listen.mockImplementation(async (_: string, callback: typeof emit) => {
    emit = callback
    return api.stop
  })
})
afterEach(cleanup)

describe('background audio mute recovery notice', () => {
  it('queries only after subscribing and never restores without user consent', async () => {
    api.invoke.mockResolvedValue(pending)
    render(<BackgroundMuteNotice />)
    expect(await screen.findByRole('alert')).toHaveTextContent('generalPane.muteRecovery')
    expect(api.listen.mock.invocationCallOrder[0]).toBeLessThan(
      api.invoke.mock.invocationCallOrder[0],
    )
    expect(api.invoke).toHaveBeenCalledExactlyOnceWith('get_background_mute_status')
  })
  it('uses defined button styling with visible disabled and keyboard-focus states', async () => {
    api.invoke.mockResolvedValue({ ...pending, canRestore: false })
    render(<BackgroundMuteNotice />)
    const button = await screen.findByRole('button', { name: 'generalPane.muteRestore' })
    expect(button).toHaveClass(
      'btn-outline',
      'min-h-9',
      'disabled:opacity-40',
      'focus-visible:outline-2',
    )
    expect(button).not.toHaveClass('btn-secondary')
    expect(screen.getByRole('alert')).toHaveClass('w-[calc(100vw-2.5rem)]', 'max-w-sm')
    expect(button.parentElement).toHaveClass('flex-wrap')
  })
  it.each([true, false])('resolves with user choice restore=%s', async (restore) => {
    api.invoke.mockResolvedValueOnce(pending).mockResolvedValueOnce(clear)
    render(<BackgroundMuteNotice />)
    const button = await screen.findByRole('button', {
      name: restore ? 'generalPane.muteRestore' : 'generalPane.muteKeep',
    })
    fireEvent.click(button)
    await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
    expect(api.invoke).toHaveBeenLastCalledWith('resolve_background_mute_recovery', { restore })
  })
  it('offers discard only for invalid records and disables both choices during recording', async () => {
    api.invoke.mockResolvedValue({ ...pending, canRestore: false })
    render(<BackgroundMuteNotice />)
    expect(await screen.findByRole('button', { name: 'generalPane.muteRestore' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'generalPane.muteKeep' })).toBeEnabled()
    act(() => emit({ payload: { ...pending, canRestore: false, canDiscard: false } }))
    expect(screen.getByRole('button', { name: 'generalPane.muteKeep' })).toBeDisabled()
  })
  it('keeps recovery visible after a failed action', async () => {
    api.invoke.mockResolvedValueOnce(pending).mockRejectedValueOnce(new Error('device'))
    render(<BackgroundMuteNotice />)
    fireEvent.click(await screen.findByRole('button', { name: 'generalPane.muteRestore' }))
    expect(await screen.findByText('generalPane.muteRestoreFailed')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'generalPane.muteRestore' })).toBeEnabled()
  })
  it('does not let a stale startup query overwrite newer recovery events', async () => {
    let finish!: (status: BackgroundMuteStatus) => void
    api.invoke.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    render(<BackgroundMuteNotice />)
    await waitFor(() => expect(api.invoke).toHaveBeenCalled())
    act(() => emit({ payload: pending }))
    await act(async () => finish(clear))
    expect(screen.getByRole('alert')).toHaveTextContent('generalPane.muteRecovery')
  })
  it.each(['resolve', 'reject'] as const)(
    'ignores a stale recovery action %s after a newer recording event',
    async (outcome) => {
      let finish!: (status: BackgroundMuteStatus) => void
      let fail!: (error: Error) => void
      api.invoke.mockResolvedValueOnce(pending).mockImplementationOnce(
        () =>
          new Promise((resolve, reject) => {
            finish = resolve
            fail = reject
          }),
      )
      render(<BackgroundMuteNotice />)
      const button = await screen.findByRole('button', { name: 'generalPane.muteRestore' })
      act(() => {
        fireEvent.click(button)
        fireEvent.click(button)
      })
      expect(api.invoke).toHaveBeenCalledTimes(2)
      act(() => emit({ payload: { ...pending, canRestore: false, canDiscard: false } }))
      await act(async () => (outcome === 'resolve' ? finish(clear) : fail(new Error('old'))))
      expect(screen.getByRole('alert')).toHaveTextContent('generalPane.muteRecovery')
      expect(screen.getByRole('button', { name: 'generalPane.muteRestore' })).toBeDisabled()
      expect(screen.queryByText('generalPane.muteRestoreFailed')).toBeNull()
    },
  )
  it('does not let a rejected startup query overwrite a newer recovery event', async () => {
    let fail!: (error: Error) => void
    api.invoke.mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          fail = reject
        }),
    )
    render(<BackgroundMuteNotice />)
    await waitFor(() => expect(api.invoke).toHaveBeenCalled())
    act(() => emit({ payload: pending }))
    await act(async () => fail(new Error('old query')))
    expect(screen.getByRole('alert')).toHaveTextContent('generalPane.muteRecovery')
  })
  it('deduplicates dismissed errors but shows new failures', async () => {
    api.invoke.mockResolvedValue({ ...clear, error: 'query' })
    render(<BackgroundMuteNotice />)
    fireEvent.click(await screen.findByRole('button', { name: 'generalPane.muteDismiss' }))
    act(() => emit({ payload: { ...clear, error: 'query' } }))
    expect(screen.queryByRole('alert')).toBeNull()
    act(() => emit({ payload: { ...clear, error: 'device' } }))
    expect(screen.getByRole('alert')).toHaveTextContent('generalPane.muteFailure')
  })
  it('reports an unavailable worker instead of silently hiding errors', async () => {
    api.invoke.mockRejectedValue(new Error('worker'))
    render(<BackgroundMuteNotice />)
    expect(await screen.findByRole('alert')).toHaveTextContent('generalPane.muteFailure')
  })
  it('unsubscribes even if registration resolves after unmount', async () => {
    let finish!: (stop: () => void) => void
    api.listen.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          finish = resolve
        }),
    )
    const { unmount } = render(<BackgroundMuteNotice />)
    unmount()
    await act(async () => finish(api.stop))
    expect(api.stop).toHaveBeenCalledOnce()
    expect(api.invoke).not.toHaveBeenCalled()
  })
  it('does nothing in browser previews', () => {
    api.isTauri.mockReturnValue(false)
    render(<BackgroundMuteNotice />)
    expect(api.listen).not.toHaveBeenCalled()
    expect(api.invoke).not.toHaveBeenCalled()
  })
})
