import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { DesktopPracticeStep } from '../DesktopPracticeStep'
import { useAppStore } from '../../../stores/appStore'

const mocks = vi.hoisted(() => ({
  start: vi.fn(),
  stop: vi.fn(),
  cancel: vi.fn(),
  practiceShortcut: vi.fn(),
  checkAccessibilityPermission: vi.fn(),
  requestAccessibilityPermission: vi.fn(),
  waitForAccessibilityPermission: vi.fn(),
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
vi.mock('../usePracticeShortcut', () => ({ usePracticeShortcut: mocks.practiceShortcut }))
vi.mock('../../Settings/shared/useAutoSaveConfig', () => ({ enqueueConfigSave: vi.fn() }))
vi.mock('../../../lib/hotkeyLabels', () => ({
  useVoiceHotkeys: () => ({ dictate: 'Fn', translate: 'Fn+Shift', ask: 'Fn+Space' }),
  hotkeyParts: (hotkey: string) => hotkey.split('+'),
}))
vi.mock('../../Capsule/Waveform', () => ({ Waveform: () => <span /> }))
vi.mock('../PracticeSurface', () => ({ PracticeSurface: () => <span /> }))
vi.mock('../../../lib/tauri', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../../lib/tauri')>()),
  checkAccessibilityPermission: mocks.checkAccessibilityPermission,
  requestAccessibilityPermission: mocks.requestAccessibilityPermission,
  waitForAccessibilityPermission: mocks.waitForAccessibilityPermission,
  openMacKeyboardSettings: mocks.openMacKeyboardSettings,
}))

const startLabel = 'onboarding.desktopPractice.startWithButton'
const grantLabel = 'onboarding.done.grantPermission'

beforeEach(() => {
  mocks.checkAccessibilityPermission.mockReset().mockResolvedValue(true)
  mocks.requestAccessibilityPermission.mockReset().mockResolvedValue(false)
  mocks.waitForAccessibilityPermission.mockReset().mockResolvedValue(false)
  useAppStore.setState((state) => ({
    config: { ...state.config, insertion_strategy: 'auto' },
  }))
})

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

it('offers the macOS Fn system setting when Accessibility is already authorized', async () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  render(<DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />)
  expect(await screen.findByText('onboarding.desktopPractice.fnSettingsHint')).toBeVisible()
  expect(mocks.requestAccessibilityPermission).not.toHaveBeenCalled()
  fireEvent.click(
    screen.getByRole('button', { name: 'onboarding.desktopPractice.openKeyboardSettings' }),
  )
  expect(mocks.openMacKeyboardSettings).toHaveBeenCalledOnce()
})

it('waits for Accessibility authorization before enabling the practice controls', async () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  mocks.checkAccessibilityPermission.mockResolvedValue(false)
  mocks.waitForAccessibilityPermission.mockResolvedValueOnce(false).mockResolvedValueOnce(true)
  const onCompleted = vi.fn()
  render(<DesktopPracticeStep onCompleted={onCompleted} onSurfaceChange={() => {}} />)

  const grant = await screen.findByRole('button', { name: grantLabel })
  expect(screen.queryByRole('button', { name: startLabel })).toBeNull()
  expect(mocks.practiceShortcut).not.toHaveBeenCalled()
  expect(onCompleted).toHaveBeenCalledWith(false)

  fireEvent.click(grant)
  await waitFor(() => expect(mocks.waitForAccessibilityPermission).toHaveBeenCalledOnce())
  await waitFor(() => expect(grant).toBeEnabled())
  expect(screen.queryByRole('button', { name: startLabel })).toBeNull()

  fireEvent.click(grant)
  const start = await screen.findByRole('button', { name: startLabel })
  expect(mocks.requestAccessibilityPermission).toHaveBeenCalledTimes(2)
  expect(mocks.practiceShortcut).toHaveBeenCalled()
  expect(useAppStore.getState().accessibilityTrusted).toBe(true)
  expect(mocks.start).not.toHaveBeenCalled()
  fireEvent.click(start)
  expect(mocks.start).toHaveBeenCalledOnce()
})

it('recognizes permission granted in System Settings when the window regains focus', async () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  mocks.checkAccessibilityPermission.mockResolvedValueOnce(false).mockResolvedValue(true)
  render(<DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />)

  expect(await screen.findByRole('button', { name: grantLabel })).toBeVisible()
  fireEvent.focus(window)
  expect(await screen.findByRole('button', { name: startLabel })).toBeEnabled()
  expect(mocks.requestAccessibilityPermission).not.toHaveBeenCalled()
})

it('allows copy-only practice on macOS with shortcuts that do not use Fn', () => {
  vi.spyOn(navigator, 'platform', 'get').mockReturnValue('MacIntel')
  const dictation = { primary: '/', modifiers: ['Ctrl'] }
  useAppStore.setState(({ config }) => ({
    config: {
      ...config,
      insertion_strategy: 'clipboardCopyOnly',
      hotkey: 'Ctrl+/',
      ask_hotkey: '',
      hotkeys: {
        ...config.hotkeys,
        dictation,
        dictationBindings: [dictation],
        ask: null,
        askBindings: [],
        translate: null,
        translateBindings: [],
      },
    },
  }))
  render(<DesktopPracticeStep onCompleted={() => {}} onSurfaceChange={() => {}} />)

  fireEvent.click(screen.getByRole('button', { name: startLabel }))
  expect(mocks.start).toHaveBeenCalledOnce()
  expect(mocks.checkAccessibilityPermission).not.toHaveBeenCalled()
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
