import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { PermissionsStep } from '../PermissionsStep'
import { checkAccessibilityPermission, resumeHotkey } from '../../../lib/tauri'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))
vi.mock('../../../stores/appStore', () => ({
  useAppStore: (selector: (state: unknown) => unknown) =>
    selector({
      config: {
        hotkey: 'Fn',
        ask_hotkey: 'Fn+Space',
        insertion_strategy: 'clipboardCopyOnly',
        stt_provider: 'cloud',
        hotkeys: { dictation: { primary: 'Fn', modifiers: [] } },
      },
    }),
}))
vi.mock('../../../lib/tauri', () => ({
  checkAccessibilityPermission: vi.fn(),
  requestAccessibilityPermission: vi.fn(),
  waitForAccessibilityPermission: vi.fn(),
  resumeHotkey: vi.fn(),
  startMicrophonePreview: vi.fn().mockResolvedValue(1),
  stopMicrophonePreview: vi.fn().mockResolvedValue(undefined),
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it('keeps all three permission rows in one group and waits for native registration before ready', async () => {
  Object.defineProperty(navigator, 'platform', { value: 'MacIntel', configurable: true })
  vi.mocked(checkAccessibilityPermission).mockResolvedValue(true)
  let finish: () => void = () => {}
  vi.mocked(resumeHotkey).mockReturnValue(
    new Promise<void>((resolve) => {
      finish = resolve
    }),
  )
  const { container } = render(<PermissionsStep />)
  const rows = container.querySelectorAll('[data-permission]')
  expect(rows).toHaveLength(3)
  expect(rows[0].parentElement).toBe(rows[1].parentElement)
  expect(rows[1].parentElement).toBe(rows[2].parentElement)
  await waitFor(() => expect(resumeHotkey).toHaveBeenCalledOnce())
  expect(rows[1].textContent).not.toContain('onboarding.permissions.status.ready')
  await act(async () => finish())
  expect(rows[1].textContent).toContain('onboarding.permissions.status.ready')
})

it('does not report ready after a failed native shortcut registration', async () => {
  vi.mocked(checkAccessibilityPermission).mockResolvedValue(true)
  vi.mocked(resumeHotkey).mockRejectedValue(new Error('Synthetic registration failure'))
  const { container } = render(<PermissionsStep />)
  await screen.findByRole('alert')
  expect(container.querySelector('[data-permission="textOutput"]')?.textContent).not.toContain(
    'onboarding.permissions.status.ready',
  )
  expect(screen.getAllByRole('button', { name: 'onboarding.permissions.fix' }).length).toBe(1)
  fireEvent.click(container.querySelector('[data-permission="textOutput"] button')!)
})
