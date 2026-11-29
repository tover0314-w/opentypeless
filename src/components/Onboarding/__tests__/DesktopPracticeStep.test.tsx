import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DesktopPracticeStep } from '../DesktopPracticeStep'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  cancel: vi.fn(),
}))

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key, i18n: { language: 'zh' } }),
}))
vi.mock('../usePracticeSession', () => ({
  usePracticeSession: () => ({
    snapshot: null,
    starting: false,
    failed: false,
    ...mocks,
  }),
}))
vi.mock('../usePracticeShortcut', () => ({ usePracticeShortcut: () => {} }))
vi.mock('../../../lib/hotkeyLabels', () => ({
  useVoiceHotkeys: () => ({ dictate: 'Fn', translate: 'Fn+Shift', ask: 'Fn+Space' }),
  hotkeyParts: (hotkey: string) => hotkey.split('+'),
}))
vi.mock('../../Capsule/Waveform', () => ({ Waveform: () => <span /> }))
vi.mock('../PracticeSurface', () => ({ PracticeSurface: () => <span /> }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

it('has no duplicate capsule or standalone volume meter and cancels with Escape', () => {
  const { container } = render(
    <DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />,
  )
  expect(screen.queryByRole('button', { name: 'practice.start' })).toBeNull()
  expect(container.querySelector('meter')).toBeNull()
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(mocks.cancel).toHaveBeenCalledOnce()
})
