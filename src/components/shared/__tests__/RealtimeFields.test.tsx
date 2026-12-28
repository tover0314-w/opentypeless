import { cleanup, fireEvent, render, screen, waitFor, act } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { capsuleErrorKeyFromPayload } from '../../../lib/capsuleError'
import { isAppConfigSnapshot } from '../../../lib/appConfigSnapshot'
import { useAppStore } from '../../../stores/appStore'
import { readCredential, setCredential, testRealtimeConnection } from '../../../lib/tauri'
import { RealtimeFields } from '../RealtimeFields'
import { chooseOption } from './selectTestUtils'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('../../../lib/tauri', () => ({
  realtimeCredentialSlot: vi.fn(async ({ endpoint }) =>
    new URL(endpoint).hostname === 'a.example' ? 'slot-a' : 'slot-b',
  ),
  readCredential: vi.fn(),
  setCredential: vi.fn(),
  testRealtimeConnection: vi.fn(),
}))
const endpoint = (value: string) =>
  fireEvent.change(screen.getByLabelText('realtime.endpoint'), { target: { value } })
const settings = () => useAppStore.getState().config.stt_realtime
const testButton = () => screen.findByText('onboarding.stt.testButton')

afterEach(cleanup)

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(readCredential).mockResolvedValue(null)
  const initial = useAppStore.getInitialState()
  useAppStore.setState({
    ...initial,
    config: {
      ...initial.config,
      stt_provider: 'custom-openai-realtime',
      stt_realtime: { ...initial.config.stt_realtime, model: 'mock' },
    },
  })
  render(<RealtimeFields />)
})

it('keeps invalid URLs out of settings and scopes plaintext consent to one endpoint', async () => {
  endpoint('wss://a.example/stream?token=invalid')
  expect(screen.getByRole('alert')).toBeTruthy()
  expect(settings().endpoint).toBe('')
  endpoint('ws://a.example/stream')
  expect(settings().endpoint).toBe('')
  fireEvent.click(screen.getByRole('checkbox'))
  expect(settings()).toMatchObject({
    endpoint: 'ws://a.example/stream',
    allow_insecure_remote: true,
  })
  await testButton()
  endpoint('ws://b.example/stream')
  expect(settings()).toMatchObject({ endpoint: '', allow_insecure_remote: false })
  expect(screen.queryByLabelText('settings.apiKey')).toBeNull()
})

it('flushes only to the original slot and ignores a stale probe after changing endpoint', async () => {
  let resolve!: (latency: number) => void
  vi.mocked(testRealtimeConnection).mockReturnValueOnce(
    new Promise<number>((done) => {
      resolve = done
    }),
  )
  endpoint('wss://a.example/stream')
  fireEvent.change(await screen.findByLabelText('settings.apiKey'), {
    target: { value: 'synthetic' },
  })
  fireEvent.click(await testButton())
  await waitFor(() => expect(testRealtimeConnection).toHaveBeenCalledTimes(1))
  expect(setCredential).toHaveBeenCalledWith('stt', 'slot-a', 'synthetic')
  endpoint('wss://b.example/stream')
  await waitFor(() => expect(readCredential).toHaveBeenCalledWith('stt', 'slot-b'))
  expect((screen.getByLabelText('settings.apiKey') as HTMLInputElement).value).toBe('')
  await act(async () => resolve(12))
  expect(useAppStore.getState().sttTestStatus).toBe('idle')
  expect(setCredential).toHaveBeenCalledTimes(1)
})

it('does not probe with an old vault value after a failed write', async () => {
  const log = vi.spyOn(console, 'error').mockImplementation(() => {})
  try {
    vi.mocked(setCredential).mockRejectedValueOnce(new Error('unavailable'))
    endpoint('wss://a.example/stream')
    fireEvent.change(await screen.findByLabelText('settings.apiKey'), {
      target: { value: 'synthetic' },
    })
    fireEvent.click(await testButton())
    await screen.findByText('realtime.vaultError')
    expect(testRealtimeConnection).not.toHaveBeenCalled()
  } finally {
    log.mockRestore()
  }
})

it('probes a keyless 16 kHz server VAD session without reading the vault', async () => {
  vi.mocked(testRealtimeConnection).mockResolvedValue(42)
  chooseOption(screen.getByLabelText('realtime.auth'), 'none')
  chooseOption(screen.getByLabelText('realtime.rate'), '16000')
  chooseOption(screen.getByLabelText('realtime.turn'), 'vad')
  endpoint('ws://localhost/stream')
  fireEvent.click(await testButton())
  await screen.findByText(/42 ms/)
  const { config } = useAppStore.getState()
  expect(isAppConfigSnapshot(config)).toBe(true)
  expect(
    isAppConfigSnapshot({ ...config, stt_realtime: { ...settings(), secret: 'invalid' } }),
  ).toBe(false)
  expect(testRealtimeConnection).toHaveBeenCalledWith(
    expect.objectContaining({
      wire_rate: 16000,
      authentication: 'none',
      turn_detection: { server_vad_ordered_pong: { silence_ms: 640 } },
    }),
    expect.any(String),
  )
  expect(readCredential).not.toHaveBeenCalled()
})

it.each([
  'realtime_permission',
  'realtime_tls',
  'realtime_network',
  'stt_timeout',
  'private-marker',
])('only shows safe connection errors: %s', async (code) => {
  endpoint('ws://localhost/stream')
  chooseOption(screen.getByLabelText('realtime.auth'), 'none')
  vi.mocked(testRealtimeConnection).mockRejectedValueOnce(code)
  fireEvent.click(await testButton())
  const expected =
    code === 'private-marker' ? 'onboarding.stt.connectionFail' : 'capsule.errors.' + code
  await screen.findByText(expected)
  expect(screen.queryByText('private-marker')).toBeNull()
  if (code.startsWith('realtime_')) {
    expect(capsuleErrorKeyFromPayload({ code })).toBe(code)
    expect(capsuleErrorKeyFromPayload(code)).toBe(code)
  }
})
it('edits silence only in VAD mode and restores the last valid value', () => {
  chooseOption(screen.getByLabelText('realtime.turn'), 'vad')
  const input = () =>
    screen.getByRole('spinbutton', { name: 'realtime.silence' }) as HTMLInputElement
  expect(input().value).toBe('640')
  expect(screen.getByText('realtime.vadHint')).toBeTruthy()
  for (const value of ['2000', '65536', '0', '1.5', '']) {
    fireEvent.change(input(), { target: { value } })
    fireEvent.blur(input())
    expect(input().value).toBe('2000')
  }
  chooseOption(screen.getByLabelText('realtime.turn'), 'manual')
  expect(screen.queryByRole('spinbutton')).toBeNull()
  expect(screen.getByText('realtime.manualHint')).toBeTruthy()
  expect(screen.queryByText('realtime.vadHint')).toBeNull()
})

it.each(['\u0001', '\u000b', '\u007f', '\u009f'])(
  'rejects a control character in the endpoint before saving: %j',
  (bad) => {
    endpoint('wss://a.example/stream' + bad)
    expect(screen.getByRole('alert')).toBeTruthy()
    expect(settings().endpoint).toBe('')
    expect(screen.queryByText('onboarding.stt.testButton')).toBeNull()
    expect(readCredential).not.toHaveBeenCalled()
  },
)
