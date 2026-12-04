import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { DesktopPracticeStep } from '../DesktopPracticeStep'
import { useAppStore } from '../../../stores/appStore'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  cancel: vi.fn(),
  openMacKeyboardSettings: vi.fn().mockResolvedValue(undefined),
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
vi.mock('../../Settings/shared/useAutoSaveConfig', () => ({ enqueueConfigSave: vi.fn() }))
vi.mock('../../../lib/hotkeyLabels', () => ({
  useVoiceHotkeys: () => ({ dictate: 'Fn', translate: 'Fn+Shift', ask: 'Fn+Space' }),
  hotkeyParts: (hotkey: string) => hotkey.split('+'),
}))
vi.mock('../../Capsule/Waveform', () => ({ Waveform: () => <span /> }))
vi.mock('../PracticeSurface', () => ({ PracticeSurface: () => <span /> }))
vi.mock('../../../lib/tauri', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/tauri')>()),
  openMacKeyboardSettings: mocks.openMacKeyboardSettings,
}))

afterEach(() => {
  cleanup()
  useAppStore.setState(useAppStore.getInitialState())
  vi.clearAllMocks()
  vi.restoreAllMocks()
})

it('can start practice without a shortcut and cancels with Escape', () => {
  const { container } = render(
    <DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />,
  )
  fireEvent.click(
    screen.getByRole('button', { name: 'onboarding.desktopPractice.startWithButton' }),
  )
  expect(mocks.start).toHaveBeenCalledOnce()
  expect(container.querySelector('meter')).toBeNull()
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(mocks.cancel).toHaveBeenCalledOnce()
})

it('offers the macOS Fn system setting before practice', () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  render(<DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />)
  expect(screen.getByText('onboarding.desktopPractice.fnSettingsHint')).toBeVisible()
  fireEvent.click(
    screen.getByRole('button', { name: 'onboarding.desktopPractice.openKeyboardSettings' }),
  )
  expect(mocks.openMacKeyboardSettings).toHaveBeenCalledOnce()
})

it('switches the exercise to match the selected practice mode', () => {
  render(<DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />)
  expect(screen.queryByText('English')).not.toBeInTheDocument()
  expect(screen.getByText('onboarding.desktopPractice.sentence')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'home.modes.ask.title' }))
  expect(screen.getByText('onboarding.desktopPractice.askSentence')).toBeInTheDocument()
  expect(screen.queryByText('onboarding.desktopPractice.sentence')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'home.modes.translate.title' }))
  expect(screen.getByText('onboarding.desktopPractice.translateSentence')).toBeInTheDocument()
  expect(screen.getByText('English')).toBeInTheDocument()
  act(() =>
    useAppStore.getState().updateConfig({ translation: { targets: ['ja'], active_target: 'ja' } }),
  )
  expect(screen.getByText('日本語')).toBeInTheDocument()
  expect(screen.queryByText('English')).not.toBeInTheDocument()
  expect(screen.queryByText('onboarding.desktopPractice.askSentence')).toBeNull()
  expect(mocks.cancel).toHaveBeenCalledTimes(2)
})
