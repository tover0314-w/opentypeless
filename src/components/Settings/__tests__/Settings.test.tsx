/**
 * Settings 组件测试集
 *
 * 覆盖以下范围：
 * 1. Tab 切换 — 点击侧边栏后正确显示对应 Pane 内容
 * 2. 动画结构 — AnimatePresence wrapper 正常渲染
 * 3. appStore.llmModels — 状态提升：初始值、读写、reset
 * 4. LlmPane provider 切换 — 清空 models 缓存
 * 5. LlmPane useEffect skip — 已有缓存时不再触发 debounce fetch
 * 6. Autosave — 配置变更自动保存，失败时回滚到后端真值
 * 7. appStore getInitialState — llmModels 在 reset 后为空数组
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, act, cleanup, within } from '@testing-library/react'
import React from 'react'
import { useAppStore } from '../../../stores/appStore'
import { getPlatformCapabilities } from '../../../lib/tauri'

// 每个测试后清理 DOM，防止多次 render 的节点积累导致 getByText 找到多个元素
afterEach(async () => {
  for (const key of ['/', 'c', 'k', 'Escape', 'Control', 'Shift', 'Alt', 'Meta']) {
    fireEvent.keyUp(window, { key })
  }
  await act(async () => cleanup())
})

// ─── Mock framer-motion ───────────────────────────────────────────────────────
// 过滤掉所有 framer-motion 专有 prop，避免 React DOM 警告和 getByText 多元素问题
const MOTION_PROPS = new Set([
  'initial',
  'animate',
  'exit',
  'transition',
  'variants',
  'whileHover',
  'whileTap',
  'whileFocus',
  'whileDrag',
  'whileInView',
  'layoutId',
  'layout',
  'drag',
  'dragConstraints',
  'onAnimationComplete',
])
const motionComponentCache = new Map<string, React.ComponentType<any>>()

vi.mock('framer-motion', () => ({
  useReducedMotion: () => false,
  AnimatePresence: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  motion: new Proxy(
    {},
    {
      get: (_t, tag: string) => {
        if (!motionComponentCache.has(tag)) {
          motionComponentCache.set(tag, ({ children, ...rest }: any) => {
            const domProps: Record<string, unknown> = {}
            for (const [k, v] of Object.entries(rest)) {
              if (!MOTION_PROPS.has(k)) domProps[k] = v
            }
            return React.createElement(tag as string, { 'data-motion': tag, ...domProps }, children)
          })
        }
        return motionComponentCache.get(tag)
      },
    },
  ),
}))

// ─── Mock react-i18next ───────────────────────────────────────────────────────
vi.mock('react-i18next', async (importOriginal) => {
  const actual = await importOriginal<typeof import('react-i18next')>()
  return {
    ...actual,
    useTranslation: () => ({
      t: (key: string) =>
        ({
          'settings.unsavedChanges': 'Unsaved changes',
          'common.save': 'Save',
          'common.saving': 'Saving...',
          'common.reset': 'Reset',
          'common.connectionFail': 'Connection failed',
        })[key] ?? key,
      i18n: { language: 'en', changeLanguage: vi.fn() },
    }),
  }
})

// ─── Mock Tauri plugins / lib/tauri ──────────────────────────────────────────
vi.mock('../../../lib/tauri', () => ({
  startMicrophonePreview: vi.fn().mockResolvedValue(1),
  getMicrophonePreviewLevel: vi.fn().mockResolvedValue(0),
  stopMicrophonePreview: vi.fn().mockResolvedValue(undefined),
  listMicrophones: vi.fn().mockResolvedValue([
    { name: 'MacBook Pro Microphone', isDefault: true, connection: 'builtIn' },
    { name: 'Studio USB Mic', isDefault: false, connection: 'usb' },
  ]),
  getConfig: vi.fn().mockResolvedValue(null),
  getSttRecordingCapability: vi.fn().mockResolvedValue({
    capability: {
      registryVersion: 1,
      providerId: 'glm-asr',
      transport: 'fileUpload',
      recommendedMaxSeconds: 30,
      hardMaxSeconds: 30,
      maxUploadBytes: 24 * 1024 * 1024,
      source: 'provider',
      explanationKey: 'recordingLimits.reasons.providerDuration',
    },
    mode: 'auto',
    requestedSeconds: 30,
    effectiveMaxSeconds: 30,
  }),
  updateHotkey: vi.fn().mockResolvedValue(undefined),
  updateAskHotkey: vi.fn().mockResolvedValue(undefined),
  askAnything: vi.fn().mockResolvedValue('A concise answer.'),
  showAskWindow: vi.fn().mockResolvedValue(undefined),
  startAskFlow: vi.fn().mockResolvedValue(undefined),
  startAskDictation: vi.fn().mockResolvedValue(undefined),
  stopAskDictation: vi.fn().mockResolvedValue({
    question: 'What is OpenTypeless?',
    answer: 'A concise answer.',
  }),
  abortAskDictation: vi.fn().mockResolvedValue(undefined),
  pauseHotkey: vi.fn().mockResolvedValue(undefined),
  resumeHotkey: vi.fn().mockResolvedValue(undefined),
  checkAccessibilityPermission: vi.fn().mockResolvedValue(true),
  requestAccessibilityPermission: vi.fn().mockResolvedValue(true),
  waitForAccessibilityPermission: vi.fn().mockResolvedValue(true),
  getPlatformCapabilities: vi.fn().mockResolvedValue({
    os: 'macos',
    sessionType: 'unknown',
    globalHotkeyReliable: true,
    keyboardOutputReliable: true,
    clipboardAutoPasteReliable: true,
    backgroundAudioMuteSupported: true,
  }),
  getHotkeyRegistrationError: vi.fn().mockResolvedValue(null),
  getHotkeyStatus: vi.fn().mockResolvedValue({
    dictation: { value: 'Ctrl+/', valid: true },
    ask: { value: 'Ctrl+.', valid: true },
    conflict: false,
    registration_error: null,
    roles: [
      {
        role: 'dictation',
        index: 0,
        display: 'Ctrl+/',
        backend: 'tauriGlobalShortcut',
        valid: true,
        conflictWith: null,
        adapter: 'tauriGlobalShortcut',
        state: 'installed',
        message: null,
        lastError: null,
      },
      {
        role: 'ask',
        index: 0,
        display: 'Ctrl+.',
        backend: 'tauriGlobalShortcut',
        valid: true,
        conflictWith: null,
        adapter: 'tauriGlobalShortcut',
        state: 'installed',
        message: null,
        lastError: null,
      },
    ],
    capability: {
      platform: 'macos',
      sessionType: 'unknown',
      supportsGlobalHotkey: true,
      supportsHoldMode: true,
      supportsReleasedEdge: true,
      supportsSideSpecificModifiers: false,
      requiresAccessibilityPermission: false,
      statusHint: null,
    },
  }),
  getSystemDiagnostics: vi.fn().mockResolvedValue({
    checkedAt: '2026-07-06T00:00:00',
    rows: [
      {
        id: 'microphone',
        status: 'ok',
        message: 'Built-in microphone / 48000 Hz',
        action: null,
        lastCheckedAt: '2026-07-06T00:00:00',
      },
      {
        id: 'hotkey',
        status: 'warning',
        message: 'Global hotkeys may be limited',
        action: null,
        lastCheckedAt: '2026-07-06T00:00:00',
      },
    ],
  }),
  setAutoStart: vi.fn().mockResolvedValue(undefined),
  testSttConnection: vi.fn().mockResolvedValue(true),
  testLlmConnection: vi.fn().mockResolvedValue(true),
  readCredential: vi.fn().mockResolvedValue(null),
  setCredential: vi.fn().mockResolvedValue(undefined),
  fetchLlmModels: vi.fn().mockResolvedValue(['gpt-4o', 'gpt-3.5-turbo']),
  getLlmModelCapability: vi.fn().mockResolvedValue('unknown'),
  addDictionaryEntry: vi.fn().mockResolvedValue(undefined),
  updateDictionaryEntry: vi.fn().mockResolvedValue(undefined),
  removeDictionaryEntry: vi.fn().mockResolvedValue(undefined),
  getDictionary: vi.fn().mockResolvedValue([]),
  addCorrectionRule: vi.fn().mockResolvedValue(undefined),
  updateCorrectionRule: vi.fn().mockResolvedValue(undefined),
  removeCorrectionRule: vi.fn().mockResolvedValue(undefined),
  setCorrectionRuleEnabled: vi.fn().mockResolvedValue(undefined),
  getCorrectionRules: vi.fn().mockResolvedValue([]),
  previewDictionaryImport: vi.fn().mockResolvedValue({
    accepted: 0,
    skippedDuplicates: 0,
    skippedInvalid: 0,
    errors: [],
  }),
  commitDictionaryImport: vi.fn().mockResolvedValue({
    accepted: 0,
    skippedDuplicates: 0,
    skippedInvalid: 0,
    errors: [],
  }),
  exportDictionaryJson: vi.fn().mockResolvedValue('{}'),
  exportDictionaryCsv: vi.fn().mockResolvedValue(''),
  listCustomAppMappings: vi.fn().mockResolvedValue([]),
  setFamilySceneAssignment: vi.fn().mockResolvedValue([]),
  updateConfig: vi.fn().mockResolvedValue(undefined),
  updateSceneConfiguration: vi.fn(),
  setActiveScene: vi.fn(),
}))

vi.mock('../../../components/toast-service', () => ({
  toast: vi.fn(),
}))

// ─── Mock @tauri-apps/plugin-opener ─────────────────────────────────────────
vi.mock('@tauri-apps/plugin-opener', () => ({ openUrl: vi.fn() }))

// ─── Mock stores/authStore ────────────────────────────────────────────────────
const mockAuthState = {
  user: null,
  plan: 'free',
  source: 'free',
  cloudWordsLimit: 0,
  licenseStatus: null,
}

vi.mock('../../../stores/authStore', () => ({
  hasManagedCloudAccess: (state: typeof mockAuthState) =>
    state.licenseStatus !== 'refunded' &&
    state.licenseStatus !== 'deactivated' &&
    ((state.source === 'creem' && state.cloudWordsLimit > 0) ||
      (state.source === 'appsumo' &&
        state.cloudWordsLimit > 0 &&
        state.licenseStatus === 'active') ||
      state.plan === 'pro'),
  useAuthStore: (selector: any) =>
    typeof selector === 'function' ? selector(mockAuthState) : mockAuthState,
}))

// ─── Import components AFTER mocks ───────────────────────────────────────────
import { Settings, SettingsModal } from '../index'
import { ModelsPage } from '../../ModelsPage'
import { chooseOption, selectedValue } from '../../shared/__tests__/selectTestUtils'
import {
  checkAccessibilityPermission,
  getConfig,
  getHotkeyRegistrationError,
  listCustomAppMappings,
  setFamilySceneAssignment,
  setAutoStart,
  startAskFlow,
  updateConfig,
  updateSceneConfiguration,
  setActiveScene,
} from '../../../lib/tauri'
import { toast } from '../../../components/toast-service'
import type { HotkeyStatus } from '../../../lib/tauri'

// ─── Helpers ─────────────────────────────────────────────────────────────────
function mockHotkeyStatus(overrides: Partial<HotkeyStatus> = {}): HotkeyStatus {
  return {
    dictation: { value: 'Ctrl+/', valid: true },
    ask: { value: 'Ctrl+.', valid: true },
    conflict: false,
    registration_error: null,
    roles: [
      {
        role: 'dictation',
        index: 0,
        display: 'Ctrl+/',
        backend: 'tauriGlobalShortcut',
        valid: true,
        conflictWith: null,
        adapter: 'tauriGlobalShortcut',
        state: 'installed',
        message: null,
        lastError: null,
      },
      {
        role: 'ask',
        index: 0,
        display: 'Ctrl+.',
        backend: 'tauriGlobalShortcut',
        valid: true,
        conflictWith: null,
        adapter: 'tauriGlobalShortcut',
        state: 'installed',
        message: null,
        lastError: null,
      },
    ],
    capability: {
      platform: 'macos',
      sessionType: 'unknown',
      supportsGlobalHotkey: true,
      supportsHoldMode: true,
      supportsReleasedEdge: true,
      supportsSideSpecificModifiers: false,
      requiresAccessibilityPermission: false,
      statusHint: null,
    },
    ...overrides,
  }
}

function resetStore() {
  useAppStore.setState(useAppStore.getInitialState())
}

function seedSavedConfig() {
  const { config } = useAppStore.getState()
  useAppStore.getState().setSavedConfig(config)
}

function renderSettings() {
  return render(<Settings />)
}

// Legacy pane labels map onto the merged settings modal tabs.
const LEGACY_TAB_LABELS: Record<string, string> = {
  'settings.general': 'settingsModal.tabs.settings',
  'settings.scenes': 'settingsModal.tabs.personalization',
  'settings.about': 'settingsModal.tabs.about',
}

// Speech recognition and AI polish moved from the Settings modal to the sidebar Models page.
const MODEL_SECTIONS = new Set(['settings.speechRecognition', 'settings.aiPolish'])

function clickSidebarItem(label: string) {
  if (MODEL_SECTIONS.has(label)) {
    cleanup()
    render(<ModelsPage />)
    return
  }
  const tabLabel = LEGACY_TAB_LABELS[label] ?? label
  const nav = screen.getByRole('navigation', { name: 'settingsModal.title' })
  const tab = within(nav).getByText(tabLabel).closest('button')
  if (!tab) throw new Error(`Settings tab not found: ${tabLabel}`)
  fireEvent.click(tab)
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Tab 切换 — 渲染正确 Pane 内容
// ─────────────────────────────────────────────────────────────────────────────
describe('Settings modal keyboard dismissal', () => {
  it('does not close when Escape cancels input method composition', () => {
    const onClose = vi.fn()
    render(<SettingsModal onClose={onClose} />)
    fireEvent.keyDown(window, { key: 'Escape', isComposing: true })
    expect(onClose).not.toHaveBeenCalled()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})

describe('Background audio mute platform capability', () => {
  beforeEach(() => {
    resetStore()
    useAppStore.getState().updateConfig({ mute_background_audio: true })
    seedSavedConfig()
  })

  it('keeps the saved toggle checked but disabled while support is unknown', () => {
    vi.mocked(getPlatformCapabilities).mockReturnValueOnce(new Promise(() => {}))
    renderSettings()
    expect(screen.getByRole('switch', { name: 'generalPane.muteWhenDictating' })).toBeDisabled()
    expect(screen.getByRole('switch', { name: 'generalPane.muteWhenDictating' })).toBeChecked()
    expect(screen.getByText('generalPane.muteChecking')).toBeVisible()
  })

  it.each(['windows', 'linux'] as const)('does not advertise unsupported mute on %s', (os) => {
    useAppStore.setState({
      platformCapabilities: {
        os,
        sessionType: 'unknown',
        globalHotkeyReliable: true,
        keyboardOutputReliable: true,
        clipboardAutoPasteReliable: true,
        backgroundAudioMuteSupported: false,
      },
    })
    renderSettings()
    const toggle = screen.getByRole('switch', { name: 'generalPane.muteWhenDictating' })
    expect(toggle).toBeDisabled()
    fireEvent.click(toggle)
    expect(useAppStore.getState().config.mute_background_audio).toBe(true)
    expect(screen.getByText('generalPane.muteUnsupported')).toBeVisible()
  })

  it.each([
    ['windows', 'generalPane.muteWindowsScope'],
    ['macos', 'generalPane.muteWhenDictatingDesc'],
  ] as const)('enables supported mute and describes its scope on %s', (os, description) => {
    useAppStore.setState({
      platformCapabilities: {
        os,
        sessionType: 'unknown',
        globalHotkeyReliable: true,
        keyboardOutputReliable: true,
        clipboardAutoPasteReliable: true,
        backgroundAudioMuteSupported: true,
      },
    })
    renderSettings()
    const toggle = screen.getByRole('switch', { name: 'generalPane.muteWhenDictating' })
    expect(toggle).toBeEnabled()
    expect(screen.getByText(description)).toBeVisible()
    fireEvent.click(toggle)
    expect(useAppStore.getState().config.mute_background_audio).toBe(false)
  })
})

describe('Settings tab 切换', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
  })

  it.each([
    { mode: 'auto', label: 'settings.autoPressMode' },
    { mode: 'toggle', label: 'settings.toggleOnOff' },
    { mode: 'hold', label: 'settings.holdToTalk' },
  ])(
    'persists $mode from the actual trigger button without losing bindings',
    async ({ mode, label }) => {
      const state = useAppStore.getState()
      const extra = { primary: '9', modifiers: ['Ctrl', 'Alt'] }
      state.updateConfig({
        hotkeys: {
          ...state.config.hotkeys,
          dictationMode: mode === 'hold' ? 'toggle' : 'hold',
          dictationBindings: [state.config.hotkeys.dictation, extra],
        },
      })
      seedSavedConfig()
      vi.mocked(updateConfig).mockClear()
      renderSettings()
      fireEvent.click(screen.getByRole('button', { name: label }))
      await waitFor(() =>
        expect(updateConfig).toHaveBeenCalledWith(
          expect.objectContaining({
            hotkey_mode: mode,
            hotkeys: expect.objectContaining({
              dictationMode: mode,
              dictationBindings: [state.config.hotkeys.dictation, extra],
            }),
          }),
          expect.stringMatching(
            /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i,
          ),
        ),
      )
      expect(useAppStore.getState().savedConfig?.hotkey_mode).toBe(mode)
    },
  )

  it('lays out Settings in the expected order', () => {
    renderSettings()

    const headings = screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(headings).toEqual([
      'settings.hotkey',
      'generalPane.language',
      'generalPane.audio',
      'generalPane.general',
      'generalPane.input',
    ])
    expect(screen.getByText('shortcuts.dictateTitle')).toBeDefined()
    expect(screen.getByText('shortcuts.translateTitle')).toBeDefined()
    expect(screen.getByText('shortcuts.askTitle')).toBeDefined()
    expect(screen.getByText('shortcuts.pasteLastTitle')).toBeDefined()
    expect(screen.getByText('generalPane.appearance')).toBeDefined()
    expect(screen.getByText('generalPane.launchAtLogin')).toBeDefined()
    expect(screen.getByLabelText('settings.tryAsk')).toBeDefined()
    expect(screen.queryByText('settings.diagnostics')).toBeNull()
    expect(screen.queryByText('generalPane.dictationLanguage')).toBeNull()
    expect(screen.queryByText('generalPane.translationTargets')).toBeNull()
    expect(screen.queryByText('languageVariants.title')).toBeNull()
  })
  it('pairs each visible general settings row with a description', () => {
    const { container } = renderSettings()
    const rows = container.querySelectorAll('.settings-row-label')
    expect(rows.length).toBeGreaterThan(10)
    for (const row of rows) {
      expect(row.children.length, row.textContent ?? '').toBe(2)
    }
  })
  it('keeps all four shortcut editors inside the migrated scrolling settings pane', () => {
    renderSettings()
    const navigation = screen.getByRole('navigation', { name: 'settingsModal.title' })
    expect(within(navigation).getAllByRole('button')).toHaveLength(5)
    for (const label of [
      'shortcuts.dictateTitle',
      'shortcuts.translateTitle',
      'shortcuts.askTitle',
      'shortcuts.pasteLastTitle',
    ]) {
      const group = screen.getByRole('group', { name: label })
      expect(group.closest('.settings-dialog-content')).not.toBeNull()
      expect(within(group).getByRole('button', { name: /shortcuts.change/ })).toBeEnabled()
    }
  })

  it('shows each shortcut as keycaps with Add another', () => {
    renderSettings()

    const dictate = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    expect(within(dictate).getByRole('button', { name: /shortcuts.change/ })).toBeDefined()
    expect(screen.getAllByRole('button', { name: 'shortcuts.addAnother' }).length).toBeGreaterThan(
      0,
    )
    expect(screen.queryByText('settings.restoreClipboardAfterPaste')).toBeNull()
    expect(screen.queryByText('settings.maxRecordingDuration')).toBeNull()
  })

  it('does not offer additional bindings for the single-binding paste-last role', () => {
    renderSettings()
    const group = screen.getByRole('group', { name: 'shortcuts.pasteLastTitle' })
    expect(within(group).queryByRole('button', { name: 'shortcuts.addAnother' })).toBeNull()
  })

  it('restores primary shortcut order after a failed save and persists a retry', async () => {
    const state = useAppStore.getState()
    const originalPrimary = state.config.hotkeys.dictation
    const alternate = { primary: 'K', modifiers: ['Ctrl', 'Shift'] }
    state.updateConfig({
      hotkeys: {
        ...state.config.hotkeys,
        dictationBindings: [originalPrimary, alternate],
      },
    })
    seedSavedConfig()
    const baseline = structuredClone(useAppStore.getState().config)
    vi.mocked(getConfig).mockResolvedValueOnce(baseline)
    vi.mocked(updateConfig).mockRejectedValueOnce(new Error('disk full'))
    renderSettings()
    const group = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    fireEvent.click(within(group).getByRole('button', { name: 'settings.shortcutMakePrimary' }))
    await waitFor(() => expect(getConfig).toHaveBeenCalled())
    await waitFor(() => {
      expect(useAppStore.getState().config.hotkeys).toEqual(baseline.hotkeys)
      expect(useAppStore.getState().savedConfig?.hotkeys).toEqual(baseline.hotkeys)
    })
    expect(toast).toHaveBeenCalledWith('disk full', 'error')
    fireEvent.click(within(group).getByRole('button', { name: 'settings.shortcutMakePrimary' }))
    await waitFor(() =>
      expect(useAppStore.getState().savedConfig?.hotkeys.dictation).toEqual(alternate),
    )
    expect(useAppStore.getState().savedConfig?.hotkeys.dictationBindings).toEqual([
      alternate,
      originalPrimary,
    ])
    expect(useAppStore.getState().config.hotkey_mode).toBe(baseline.hotkey_mode)
    expect(useAppStore.getState().savedConfig?.hotkeys.askBindings).toEqual(
      baseline.hotkeys.askBindings,
    )
  })

  it('resumes global shortcuts when the settings unmounts during recording', async () => {
    const { resumeHotkey } = await import('../../../lib/tauri')
    vi.mocked(resumeHotkey).mockClear()
    const { unmount } = renderSettings()
    const group = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    fireEvent.click(within(group).getByRole('button', { name: /shortcuts.change/ }))
    unmount()
    await waitFor(() => expect(resumeHotkey).toHaveBeenCalled())
  })

  it('saves a recorded shortcut before resuming global shortcuts', async () => {
    const { resumeHotkey } = await import('../../../lib/tauri')
    vi.mocked(resumeHotkey).mockClear()
    vi.mocked(updateConfig).mockClear()
    vi.mocked(setActiveScene).mockReset()
    vi.mocked(updateSceneConfiguration).mockReset()
    let finishSave!: () => void
    vi.mocked(updateConfig).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve
      }),
    )
    renderSettings()
    const group = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    fireEvent.click(within(group).getByRole('button', { name: /shortcuts.change/ }))
    await waitFor(() => expect(group.querySelector('[data-capture-ready="true"]')).not.toBeNull())
    fireEvent.keyDown(window, { key: 'k', code: 'KeyK', ctrlKey: true, shiftKey: true })
    fireEvent.keyUp(window, { key: 'k', code: 'KeyK' })
    fireEvent.keyUp(window, { key: 'Control' })
    fireEvent.keyUp(window, { key: 'Shift' })
    await waitFor(() => expect(finishSave).toBeTypeOf('function'))
    const resumedBeforeSave = vi.mocked(resumeHotkey).mock.calls.length
    await act(async () => finishSave())
    expect(resumedBeforeSave).toBe(0)
    await waitFor(() => expect(resumeHotkey).toHaveBeenCalled())
    expect(useAppStore.getState().savedConfig?.hotkeys.dictation.primary).toBe('K')
  })

  it('resumes after an in-flight pause finishes following unmount', async () => {
    const { pauseHotkey, resumeHotkey } = await import('../../../lib/tauri')
    vi.mocked(pauseHotkey).mockClear()
    let resolvePause: () => void = () => {}
    vi.mocked(pauseHotkey).mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolvePause = resolve
        }),
    )
    vi.mocked(resumeHotkey).mockClear()
    const { unmount } = renderSettings()
    const group = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    fireEvent.click(within(group).getByRole('button', { name: /shortcuts.change/ }))
    await waitFor(() => expect(pauseHotkey).toHaveBeenCalledTimes(1))
    unmount()
    expect(resumeHotkey).not.toHaveBeenCalled()
    await act(async () => resolvePause())
    expect(resumeHotkey).toHaveBeenCalledTimes(1)
  })
  it('saves edits automatically without a save bar', async () => {
    vi.mocked(updateConfig).mockClear()
    vi.mocked(setAutoStart).mockClear()
    renderSettings()
    act(() => useAppStore.getState().updateConfig({ auto_start: false }))
    expect(screen.queryByText('Unsaved changes')).toBeNull()

    await waitFor(() => expect(useAppStore.getState().savedConfig?.auto_start).toBe(false))
    expect(vi.mocked(setAutoStart)).toHaveBeenCalledWith(false)
    expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1)
  })

  it('does not mark an unchanged backend config dirty when object key order differs', () => {
    const { config } = useAppStore.getState()
    const backendOrderedConfig = Object.fromEntries(
      Object.entries(config).reverse(),
    ) as typeof config
    useAppStore.getState().setSavedConfig(backendOrderedConfig)

    renderSettings()

    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('does not show a Wayland limitation while platform capabilities are still loading', () => {
    useAppStore.getState().setPlatformCapabilities(null)

    renderSettings()

    expect(screen.queryByText('settings.waylandHotkeyLimited')).toBeNull()
  })

  it('General pane starts Ask recording from a lightweight Try Ask entry', async () => {
    renderSettings()

    fireEvent.click(screen.getByLabelText('settings.tryAsk'))

    await waitFor(() => {
      expect(startAskFlow).toHaveBeenCalledTimes(1)
    })
  })

  it('General pane leaves macOS Accessibility to the global permission banner', () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    })
    const mockCheckAccessibilityPermission = vi.mocked(checkAccessibilityPermission)
    mockCheckAccessibilityPermission.mockClear()
    mockCheckAccessibilityPermission.mockResolvedValueOnce(false)

    try {
      renderSettings()

      expect(screen.queryByText('settings.accessibilityPermission')).toBeNull()
      expect(screen.queryByText('settings.accessibilityRequired')).toBeNull()
      expect(screen.queryByText('settings.grantPermission')).toBeNull()
      expect(mockCheckAccessibilityPermission).not.toHaveBeenCalled()
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })

  it('keeps OpenTypeless-only preferences in the Input section', () => {
    renderSettings()

    fireEvent.click(screen.getByRole('switch', { name: 'generalPane.startMinimized' }))
    expect(useAppStore.getState().config.start_minimized).toBe(true)
    expect(screen.getByRole('switch', { name: 'generalPane.launchAtLogin' })).toHaveAttribute(
      'aria-checked',
      'true',
    )
    fireEvent.click(screen.getByRole('switch', { name: 'settings.saveHistory' }))
    expect(useAppStore.getState().config.history_enabled).toBe(false)
    fireEvent.click(screen.getByRole('switch', { name: 'generalPane.hideCapsule' }))
    expect(useAppStore.getState().config.capsule_auto_hide).toBe(
      !useAppStore.getInitialState().config.capsule_auto_hide,
    )
  })

  it('switches appearance and Dock visibility from General', () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', { value: 'MacIntel', configurable: true })
    try {
      renderSettings()
      fireEvent.click(screen.getByRole('button', { name: 'generalPane.appearanceDark' }))
      expect(useAppStore.getState().config.theme).toBe('dark')
      fireEvent.click(screen.getByRole('switch', { name: 'generalPane.showInDock' }))
      expect(useAppStore.getState().config.show_in_dock).toBe(false)
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })
  it('Help opens an independent lesson without resetting onboarding or closing settings', () => {
    const onClose = vi.fn()
    useAppStore.setState({ onboardingCompleted: true, onboardingStep: 0 })
    render(<Settings initialTab="help" onClose={onClose} />)

    const beforeConfig = useAppStore.getState().config
    fireEvent.click(screen.getByRole('button', { name: 'home.modes.ask.title' }))

    expect(useAppStore.getState().onboardingCompleted).toBe(true)
    expect(useAppStore.getState().onboardingStep).toBe(0)
    expect(useAppStore.getState().config).toBe(beforeConfig)
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'home.modes.ask.title' })).toBeInTheDocument()
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'home.modes.ask.title' })).getByRole('button', {
        name: 'common.close',
      }),
    )
    expect(screen.queryByRole('dialog', { name: 'home.modes.ask.title' })).toBeNull()
    expect(screen.getByRole('button', { name: 'home.modes.translate.title' })).toBeInTheDocument()
  })

  it('General pane picks the microphone and audio preferences', async () => {
    renderSettings()

    fireEvent.click(screen.getByRole('button', { name: 'settings.microphone' }))
    fireEvent.click(await screen.findByRole('radio', { name: 'Studio USB Mic' }))
    fireEvent.click(screen.getByRole('button', { name: 'microphoneDialog.save' }))
    expect(useAppStore.getState().config.microphone_device).toBe('Studio USB Mic')

    fireEvent.click(screen.getByRole('button', { name: 'settings.microphone' }))
    fireEvent.click(await screen.findByRole('radio', { name: 'settings.micAutoDetect' }))
    fireEvent.click(screen.getByRole('button', { name: 'microphoneDialog.save' }))
    expect(useAppStore.getState().config.microphone_device).toBe('')

    fireEvent.click(screen.getByRole('switch', { name: 'generalPane.interactionSounds' }))
    expect(useAppStore.getState().config.interaction_sounds).toBe(false)
  })
  it('General pane shows compact hotkey conflict status', async () => {
    const { getHotkeyStatus } = await import('../../../lib/tauri')
    vi.mocked(getHotkeyStatus).mockResolvedValueOnce(
      mockHotkeyStatus({
        ask: { value: 'Ctrl+/', valid: true },
        conflict: true,
      }),
    )

    renderSettings()

    expect(await screen.findByText('settings.hotkeyConflict')).toBeDefined()
  })

  it('shows native registration details instead of only a generic session failure', async () => {
    const { getHotkeyStatus } = await import('../../../lib/tauri')
    const previousImplementation = vi.mocked(getHotkeyStatus).getMockImplementation()
    vi.mocked(getHotkeyStatus).mockResolvedValue(
      mockHotkeyStatus({
        registration_error: 'Input installation is waiting for the active session',
      }),
    )
    try {
      renderSettings()
      expect(
        await screen.findByText('Input installation is waiting for the active session'),
      ).toBeDefined()
    } finally {
      if (previousImplementation)
        vi.mocked(getHotkeyStatus).mockImplementation(previousImplementation)
    }
  })

  it('does not duplicate an Accessibility-limited Fn registration failure', () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    })
    useAppStore.getState().setAccessibilityTrusted(false)
    useAppStore
      .getState()
      .setHotkeyRegistrationError(
        'Failed to create macOS native hotkey EventTap; Accessibility permission may be denied',
      )

    try {
      renderSettings()

      expect(screen.queryByText('settings.hotkeyRegistrationFailed')).toBeNull()
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })

  it('keeps unrelated shortcut registration failures visible', () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    })
    useAppStore.getState().setAccessibilityTrusted(false)
    useAppStore.getState().setHotkeyRegistrationError('Shortcut is already registered')

    try {
      renderSettings()

      expect(screen.getByText('settings.hotkeyRegistrationFailed')).toBeDefined()
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })

  it('clears stale shortcut registration failures when current status recovered', async () => {
    const { getHotkeyStatus } = await import('../../../lib/tauri')
    useAppStore.getState().setHotkeyRegistrationError('Shortcut is already registered')
    vi.mocked(getHotkeyStatus).mockResolvedValueOnce(
      mockHotkeyStatus({
        registration_error: null,
      }),
    )

    renderSettings()

    await waitFor(() => {
      expect(useAppStore.getState().hotkeyRegistrationError).toBeNull()
    })
    expect(screen.queryByText('settings.hotkeyRegistrationFailed')).toBeNull()
  })

  it('re-registers failed Fn hotkeys after macOS Accessibility permission is granted', async () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    })
    const { resumeHotkey } = await import('../../../lib/tauri')
    useAppStore.getState().setAccessibilityTrusted(true)
    useAppStore
      .getState()
      .setHotkeyRegistrationError(
        'Failed to create macOS native hotkey EventTap; Accessibility permission may be denied',
      )

    try {
      renderSettings()

      await waitFor(() => {
        expect(resumeHotkey).toHaveBeenCalled()
      })
      expect(useAppStore.getState().hotkeyRegistrationError).toBeNull()
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })

  it('General pane does not expose the optional Ask hotkey disable action', () => {
    renderSettings()

    expect(screen.queryByLabelText('settings.disableAskHotkey')).toBeNull()
    expect(useAppStore.getState().config.ask_hotkey).toBe('Ctrl+.')
  })

  it('renders native single-key dictation hotkeys without marking them invalid', async () => {
    const { getHotkeyStatus } = await import('../../../lib/tauri')
    vi.mocked(getHotkeyStatus).mockResolvedValueOnce(
      mockHotkeyStatus({
        dictation: { value: 'RightAlt', valid: true },
      }),
    )
    useAppStore.getState().updateConfig({ hotkey: 'RightAlt' })
    seedSavedConfig()

    renderSettings()

    const dictate = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    expect(await within(dictate).findByText('Right Alt')).toBeDefined()
    expect(screen.queryByText('settings.hotkeyInvalid')).toBeNull()
  })
  it('does not offer macOS Fn presets on Windows', async () => {
    const originalPlatform = window.navigator.platform
    Object.defineProperty(window.navigator, 'platform', {
      value: 'Win32',
      configurable: true,
    })

    try {
      renderSettings()
      const ask = screen.getByRole('group', { name: 'shortcuts.askTitle' })
      fireEvent.click(within(ask).getByRole('button', { name: /shortcuts.change/ }))
      expect(screen.queryByRole('button', { name: 'Fn + Space' })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Right Alt' })).toBeNull()
    } finally {
      Object.defineProperty(window.navigator, 'platform', {
        value: originalPlatform,
        configurable: true,
      })
    }
  })
  it('blocks an Ask shortcut that Dictation already uses', async () => {
    renderSettings()
    const ask = screen.getByRole('group', { name: 'shortcuts.askTitle' })
    fireEvent.click(within(ask).getByRole('button', { name: /shortcuts.change/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-capture-ready="true"]')).not.toBeNull(),
    )
    fireEvent.keyDown(window, { key: '/', ctrlKey: true })
    fireEvent.keyUp(window, { key: '/', ctrlKey: true })

    expect(useAppStore.getState().config.ask_hotkey).toBe('Ctrl+.')
    expect(within(ask).getByText('shortcuts.errorInUse')).toBeDefined()
  })

  it('blocks shortcuts the system reserves', async () => {
    renderSettings()
    const ask = screen.getByRole('group', { name: 'shortcuts.askTitle' })
    fireEvent.click(within(ask).getByRole('button', { name: /shortcuts.change/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-capture-ready="true"]')).not.toBeNull(),
    )
    fireEvent.keyDown(window, { key: 'c', ctrlKey: true })
    fireEvent.keyUp(window, { key: 'c', ctrlKey: true })

    expect(useAppStore.getState().config.ask_hotkey).toBe('Ctrl+.')
    expect(within(ask).getByText('shortcuts.errorReserved')).toBeDefined()
  })
  it('adds and removes extra shortcuts but keeps the last Dictation key', async () => {
    renderSettings()
    const dictate = screen.getByRole('group', { name: 'shortcuts.dictateTitle' })
    expect(within(dictate).queryByRole('button', { name: 'shortcuts.remove' })).toBeNull()

    fireEvent.click(within(dictate).getByRole('button', { name: 'shortcuts.addAnother' }))
    await waitFor(() =>
      expect(document.querySelector('[data-capture-ready="true"]')).not.toBeNull(),
    )
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true, altKey: true })
    fireEvent.keyUp(window, { key: 'k', ctrlKey: true, altKey: true })
    expect(useAppStore.getState().config.hotkeys.dictationBindings).toHaveLength(2)

    fireEvent.click(within(dictate).getAllByRole('button', { name: 'shortcuts.remove' })[1])
    expect(useAppStore.getState().config.hotkeys.dictationBindings).toHaveLength(1)
  })
  it('点击 Speech Recognition 后显示 STT provider 字段', () => {
    renderSettings()
    clickSidebarItem('settings.speechRecognition')
    expect(screen.getAllByText('settings.provider').length).toBeGreaterThan(0)
    // STT pane 含语言选择
    expect(screen.getByText('settings.sttLanguage')).toBeDefined()
  })

  it('点击 AI Polish 后显示 LLM provider 字段', () => {
    renderSettings()
    clickSidebarItem('settings.aiPolish')
    // LLM pane 也含 provider，但还含 enableAiPolish toggle
    expect(screen.queryByText('settings.enableAiPolish')).toBeNull()
    expect(screen.getAllByText('settings.provider').length).toBeGreaterThan(0)
    expect(screen.queryByText('settings.askAnything')).toBeNull()
  })

  it('Dictionary is a top-level page, not a settings tab', () => {
    renderSettings()
    const nav = screen.getByRole('navigation', { name: 'settingsModal.title' })
    expect(within(nav).queryByText('settings.dictionary')).toBeNull()
    expect(within(nav).queryByText('settingsModal.tabs.models')).toBeNull()
  })

  it('点击 Scenes 后显示本地 scenes 空状态（user=null）', () => {
    renderSettings()
    clickSidebarItem('settings.scenes')
    expect(screen.getByText('scenes.myScenes')).toBeDefined()
    expect(screen.getByText('scenes.noCustomScenes')).toBeDefined()
    expect(screen.getByText('scenes.newScene')).toBeDefined()
    expect(screen.queryByText('scenes.cloudPacks')).toBeNull()
    expect(screen.queryByText('scenes.signInToBrowse')).toBeNull()
  })

  it('点击 About 后显示版本信息区域', () => {
    renderSettings()
    clickSidebarItem('settings.about')
    expect(screen.getByText('settings.aboutPage.version')).toBeDefined()
    expect(screen.getByText('settings.aboutPage.privacy')).toBeDefined()
  })

  it('可以在多个 tab 之间来回切换', () => {
    renderSettings()
    clickSidebarItem('settings.scenes')
    expect(screen.getByText('scenes.myScenes')).toBeDefined()

    clickSidebarItem('settings.general')
    expect(screen.getByText('settings.hotkey')).toBeDefined()
  })

  it('切换到 Scenes 后不会残留上一个设置页内容', () => {
    renderSettings()
    clickSidebarItem('settings.about')
    expect(screen.getByText('settings.aboutPage.version')).toBeDefined()
    expect(screen.getByText('settings.aboutPage.privacy')).toBeDefined()

    clickSidebarItem('settings.general')
    expect(screen.getByText('settings.hotkey')).toBeDefined()
    expect(screen.getByLabelText('settings.tryAsk')).toBeDefined()

    clickSidebarItem('settings.scenes')

    expect(screen.getByText('scenes.myScenes')).toBeDefined()
    expect(screen.queryByText('settings.askAnything')).toBeNull()
    expect(screen.queryByText('settings.hotkey')).toBeNull()
    expect(screen.queryByText('settings.enableAiPolish')).toBeNull()
  })

  it('切换 tab 后 title bar 更新', () => {
    renderSettings()
    clickSidebarItem('settings.about')
    expect(
      screen.getByRole('heading', { level: 2, name: 'settingsModal.tabs.about' }),
    ).toBeDefined()
  })

  it('records a macOS Ask shortcut and resumes global hotkeys', async () => {
    Object.defineProperty(window.navigator, 'platform', {
      value: 'MacIntel',
      configurable: true,
    })
    const { resumeHotkey, updateAskHotkey } = await import('../../../lib/tauri')
    const mockUpdateAskHotkey = vi.mocked(updateAskHotkey)
    const mockResumeHotkey = vi.mocked(resumeHotkey)
    mockUpdateAskHotkey.mockClear()
    mockResumeHotkey.mockClear()
    useAppStore.getState().updateConfig({ ask_hotkey: 'Command+.' })
    seedSavedConfig()

    renderSettings()
    const ask = screen.getByRole('group', { name: 'shortcuts.askTitle' })
    fireEvent.click(within(ask).getByRole('button', { name: /shortcuts.change/ }))
    await waitFor(() =>
      expect(document.querySelector('[data-capture-ready="true"]')).not.toBeNull(),
    )
    fireEvent.keyDown(window, { key: 'k', metaKey: true, shiftKey: true })
    fireEvent.keyUp(window, { key: 'k', metaKey: true, shiftKey: true })

    expect(useAppStore.getState().config.ask_hotkey).toBe('Command+Shift+K')
    expect(mockUpdateAskHotkey).not.toHaveBeenCalled()
    fireEvent.keyUp(window, { key: 'k' })
    await waitFor(() => expect(mockResumeHotkey).toHaveBeenCalledTimes(1))
  })
})

describe('Settings Scenes local custom scenes', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
    vi.mocked(updateConfig).mockClear()
    vi.mocked(setActiveScene).mockReset()
    vi.mocked(updateSceneConfiguration).mockReset()
    vi.mocked(listCustomAppMappings).mockReset().mockResolvedValue([])
    vi.mocked(setFamilySceneAssignment).mockReset().mockResolvedValue([])
  })

  it('clears the active scene through ID-only IPC while preserving other scene metadata', async () => {
    const scene = {
      id: 'custom_clear',
      name: 'Clear',
      description: '',
      prompt_template: 'Keep concise.',
      created_at: '',
      updated_at: '',
    }
    const config = {
      ...structuredClone(useAppStore.getState().config),
      managed_stt_capability_state: null,
      custom_scenes: [scene],
      active_scene: {
        id: scene.id,
        source: 'custom' as const,
        name: scene.name,
        prompt_template: scene.prompt_template,
      },
    }
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(setActiveScene).mockImplementationOnce(async (identifier, saveId) => {
      expect(identifier).toBeNull()
      return { configEpoch, revision: 2, saveId, config: { ...config, active_scene: null } }
    })
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByRole('button', { name: 'scenes.clearActive' }))
    await waitFor(() => expect(useAppStore.getState().configCommit?.revision).toBe(2))
    expect(setActiveScene).toHaveBeenCalledOnce()
    expect(updateSceneConfiguration).not.toHaveBeenCalled()
    expect(updateConfig).not.toHaveBeenCalled()
    expect(useAppStore.getState().config.active_scene).toBeNull()
    expect(useAppStore.getState().savedConfig?.custom_scenes).toEqual([scene])
  })

  it('commits the owned scene receipt without replaying it over newer local edits', async () => {
    const config = {
      ...structuredClone(useAppStore.getState().config),
      managed_stt_capability_state: null,
    }
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(updateSceneConfiguration).mockImplementationOnce(
      async (_expected, submitted, saveId) => {
        useAppStore.getState().updateConfig({ theme: 'dark' })
        const persisted = { ...submitted, max_recording_seconds: 600 }
        return { configEpoch, revision: 2, saveId, config: persisted }
      },
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Owned scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep concise notes.' },
    })
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(screen.queryByLabelText('scenes.sceneName')).toBeNull())
    expect(useAppStore.getState().configCommit?.revision).toBe(2)
    expect(useAppStore.getState().config.theme).toBe('dark')
    expect(useAppStore.getState().savedConfig?.max_recording_seconds).toBe(600)
    expect(updateConfig).not.toHaveBeenCalled()
  })

  it('restores the prior activation after a failed clear without discarding a newer appearance edit', async () => {
    const config = {
      ...structuredClone(useAppStore.getState().config),
      managed_stt_capability_state: null,
      active_scene: {
        id: 'legacy_scene',
        source: 'custom' as const,
        name: 'Legacy',
        prompt_template: 'Keep the previous instructions.',
      },
    }
    useAppStore.getState().initializeConfigCommit({
      configEpoch: '11111111-1111-4111-8111-111111111111',
      revision: 1,
      saveId: null,
      config,
    })
    vi.mocked(setActiveScene).mockImplementationOnce(async () => {
      useAppStore.getState().updateConfig({ theme: 'dark' })
      throw new Error('Synthetic activation persistence failure')
    })
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByRole('button', { name: 'scenes.clearActive' }))
    expect(await screen.findByText('scenes.failedToSave')).toBeInTheDocument()
    expect(useAppStore.getState().config.active_scene).toEqual(config.active_scene)
    expect(useAppStore.getState().savedConfig?.active_scene).toEqual(config.active_scene)
    expect(useAppStore.getState().config.theme).toBe('dark')
    expect(useAppStore.getState().configCommit?.revision).toBe(1)
  })

  it('keeps newer persisted scene contents when an earlier scene receipt arrives late', async () => {
    const config = {
      ...structuredClone(useAppStore.getState().config),
      managed_stt_capability_state: null,
    }
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(updateSceneConfiguration).mockImplementationOnce(
      async (_expected, submitted, saveId) => {
        const newer = {
          ...submitted,
          custom_scenes: submitted.custom_scenes.map((scene) => ({
            ...scene,
            prompt_template: 'Newer persisted instructions.',
          })),
        }
        useAppStore.getState().applyConfigCommit({
          configEpoch,
          revision: 3,
          saveId: null,
          config: newer,
        })
        return { configEpoch, revision: 2, saveId, config: submitted }
      },
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Concurrent scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Original instructions.' },
    })
    fireEvent.click(screen.getByText('Save'))
    expect(await screen.findByText('scenes.failedToSave')).toBeInTheDocument()
    expect(useAppStore.getState().configCommit?.revision).toBe(3)
    expect(useAppStore.getState().savedConfig?.custom_scenes[0].prompt_template).toBe(
      'Newer persisted instructions.',
    )
    expect(screen.getByLabelText('scenes.sceneName')).toHaveValue('Concurrent scene')
  })

  it('shows app writing modes with representative app logos and editable scene choices', async () => {
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [
        {
          id: 'custom_email',
          name: 'Warm Email',
          description: '',
          prompt_template: 'Use a warm email tone.',
          created_at: '',
          updated_at: '',
        },
      ],
      family_scene_assignments: [{ family: 'email', scene_id: 'custom_email' }],
    })
    seedSavedConfig()

    renderSettings()
    clickSidebarItem('settings.scenes')

    expect(listCustomAppMappings).not.toHaveBeenCalled()
    expect(screen.getByText('scenes.appWritingModes')).toBeInTheDocument()
    expect(screen.getByText('contextFamilies.email')).toBeInTheDocument()
    expect(screen.getByLabelText('Gmail')).toBeInTheDocument()
    expect(screen.getByLabelText('Apple Mail')).toBeInTheDocument()
    expect(screen.getByText('contextFamilies.work_chat')).toBeInTheDocument()
    expect(screen.getByLabelText('Slack')).toBeInTheDocument()
    expect(screen.getByLabelText('Lark')).toBeInTheDocument()

    const emailSelect = screen.getByRole('combobox', {
      name: 'contextFamilies.email scenes.appWritingScene',
    })
    expect(selectedValue(emailSelect)).toBe('custom_email')
    const workChatSelect = screen.getByRole('combobox', {
      name: 'contextFamilies.work_chat scenes.appWritingScene',
    })
    expect(selectedValue(workChatSelect)).toBe('')
    expect(workChatSelect).toHaveTextContent('scenes.systemModes.work_chat')
    expect(screen.getByText('scenes.builtInScenes').closest('details')).not.toHaveAttribute('open')
  })

  it('persists app writing mode scene choices without leaving settings dirty', async () => {
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [
        {
          id: 'custom_email',
          name: 'Warm Email',
          description: '',
          prompt_template: 'Use a warm email tone.',
          created_at: '',
          updated_at: '',
        },
      ],
    })
    seedSavedConfig()
    const persistedAssignments = [{ family: 'email' as const, scene_id: 'custom_email' }]
    vi.mocked(setFamilySceneAssignment).mockResolvedValue(persistedAssignments)

    renderSettings()
    clickSidebarItem('settings.scenes')

    chooseOption(
      screen.getByRole('combobox', { name: 'contextFamilies.email scenes.appWritingScene' }),
      'custom_email',
    )

    await waitFor(() => {
      expect(setFamilySceneAssignment).toHaveBeenCalledWith('email', 'custom_email')
      expect(useAppStore.getState().config.family_scene_assignments).toEqual(persistedAssignments)
      expect(useAppStore.getState().savedConfig?.family_scene_assignments).toEqual(
        persistedAssignments,
      )
    })
    expect(screen.queryByText('settings.unsavedChanges')).toBeNull()
  })

  it('lets users edit and reset system scenes from My Scenes', async () => {
    renderSettings()
    clickSidebarItem('settings.scenes')

    fireEvent.click(screen.getAllByText('scenes.systemModes.email')[1])
    fireEvent.click(screen.getByText('scenes.edit'))
    expect(screen.queryByLabelText('scenes.sceneName')).not.toBeInTheDocument()
    expect(screen.queryByLabelText('scenes.sceneDescription')).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Use a warm email body with concise bullets.' },
    })
    fireEvent.click(screen.getAllByText('Save')[0])

    await waitFor(() => expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1))
    expect(useAppStore.getState().config.system_scene_overrides).toEqual([
      {
        id: 'system_email',
        prompt_template: 'Use a warm email body with concise bullets.',
      },
    ])
    expect(screen.queryByText('settings.unsavedChanges')).toBeNull()

    fireEvent.click(await screen.findByText('scenes.resetSystemScene'))

    await waitFor(() => expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(2))
    expect(useAppStore.getState().config.system_scene_overrides).toEqual([])
  })

  it('offers save and activate while ordinary save does not activate a local scene', async () => {
    renderSettings()
    clickSidebarItem('settings.scenes')

    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Meeting Notes' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Rewrite as concise meeting notes.' },
    })
    expect(screen.getByText('scenes.saveAndActivate')).toBeInTheDocument()
    fireEvent.click(screen.getByText('Save'))

    await waitFor(() => {
      expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1)
    })

    const { config, savedConfig } = useAppStore.getState()
    expect(config.custom_scenes).toHaveLength(1)
    expect(config.active_scene).toBeNull()
    expect(savedConfig?.custom_scenes).toHaveLength(1)
    expect(savedConfig?.active_scene).toBeNull()
    expect(screen.queryByText('settings.unsavedChanges')).toBeNull()
  })

  it('uses shared field and action styles in the scene editor', () => {
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    expect(screen.getByLabelText('scenes.sceneName')).toHaveClass('field-control')
    expect(screen.getByLabelText('scenes.sceneDescription')).toHaveClass('field-control')
    expect(screen.getByLabelText('scenes.promptTemplate')).toHaveClass('field-control')
    expect(screen.getByText('Save')).toHaveClass('btn-primary')
    expect(screen.getByText('common.cancel')).toHaveClass('btn-outline')
  })

  it('saves and activates a new scene in one versioned transaction', async () => {
    const config = structuredClone(useAppStore.getState().config)
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(updateSceneConfiguration).mockImplementationOnce(
      async (_expected, desired, saveId, activateSceneId) => {
        expect(activateSceneId).toBe(desired.custom_scenes[0].id)
        expect(desired.active_scene?.id).toBe(activateSceneId)
        return { configEpoch, revision: 2, saveId, config: desired }
      },
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Active custom scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep concise.' },
    })
    fireEvent.click(screen.getByText('scenes.saveAndActivate'))
    await waitFor(() =>
      expect(useAppStore.getState().savedConfig?.active_scene?.name).toBe('Active custom scene'),
    )
    expect(updateSceneConfiguration).toHaveBeenCalledOnce()
    expect(setActiveScene).not.toHaveBeenCalled()
  })

  it('activates a builtin with ID-only IPC', async () => {
    const config = structuredClone(useAppStore.getState().config)
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(setActiveScene).mockImplementationOnce(async (sceneId, saveId) => ({
      configEpoch,
      revision: 2,
      saveId,
      config: {
        ...config,
        active_scene: {
          id: sceneId!,
          source: 'builtin',
          name: 'scenes.builtin.cleanDictation.name',
          prompt_template: 'Native builtin instructions',
        },
      },
    }))
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.builtInScenes'))
    fireEvent.click(screen.getByText('scenes.builtin.cleanDictation.name'))
    fireEvent.click(screen.getByText('scenes.activate'))
    await waitFor(() =>
      expect(useAppStore.getState().savedConfig?.active_scene?.id).toBe('builtin_clean_dictation'),
    )
    expect(setActiveScene).toHaveBeenCalledWith('builtin_clean_dictation', expect.any(String))
  })

  it('duplicates a builtin into an editable custom scene without changing activation', async () => {
    const existing = {
      id: 'custom_existing',
      name: 'Existing',
      description: '',
      prompt_template: 'Keep my original style.',
      created_at: '',
      updated_at: '',
    }
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [existing],
      active_scene: {
        id: existing.id,
        source: 'custom',
        name: existing.name,
        prompt_template: existing.prompt_template,
      },
    })
    seedSavedConfig()
    const activeBefore = useAppStore.getState().config.active_scene
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.builtInScenes'))
    fireEvent.click(screen.getByText('scenes.builtin.cleanDictation.name'))
    fireEvent.click(screen.getByText('scenes.duplicate'))
    await waitFor(() => expect(updateConfig).toHaveBeenCalledOnce())
    const { config, savedConfig } = useAppStore.getState()
    expect(config.custom_scenes).toHaveLength(2)
    expect(config.custom_scenes[0]).toEqual(existing)
    expect(config.custom_scenes[1].id).not.toBe('builtin_clean_dictation')
    expect(config.custom_scenes[1].id).not.toBe(existing.id)
    expect(config.custom_scenes[1].prompt_template).toBe(
      'Lightly clean the transcript for readability while preserving the speaker meaning, wording choices, and factual content. Do not add new information.',
    )
    expect(savedConfig?.custom_scenes).toEqual(config.custom_scenes)
    expect(config.active_scene).toEqual(activeBefore)
    expect(savedConfig?.active_scene).toEqual(activeBefore)
  })

  it.each(['builtin', 'custom'] as const)(
    'blocks repeated $kind scene duplication until saving finishes and allows retry after failure',
    async (kind) => {
      const existing = {
        id: 'custom_duplicate',
        name: 'Original scene',
        description: '',
        prompt_template: 'Keep my terminology.',
        created_at: '',
        updated_at: '',
      }
      useAppStore.getState().setConfig({
        ...useAppStore.getState().config,
        custom_scenes: [existing],
      })
      seedSavedConfig()
      let rejectSave: (reason: Error) => void = () => {}
      vi.mocked(updateConfig).mockImplementationOnce(
        () =>
          new Promise((_, reject) => {
            rejectSave = reject
          }),
      )
      renderSettings()
      clickSidebarItem('settings.scenes')
      if (kind === 'builtin') {
        fireEvent.click(screen.getByText('scenes.builtInScenes'))
        fireEvent.click(screen.getByText('scenes.builtin.cleanDictation.name'))
      } else {
        fireEvent.click(screen.getByText(existing.name))
      }
      const duplicate = screen.getByRole('button', { name: 'scenes.duplicate' })
      fireEvent.click(duplicate)
      expect(duplicate).toBeDisabled()
      fireEvent.click(duplicate)
      expect(updateConfig).toHaveBeenCalledOnce()
      expect(useAppStore.getState().config.custom_scenes).toHaveLength(2)
      await act(async () => rejectSave(new Error('disk full')))
      expect(await screen.findByText('scenes.failedToSave')).toBeInTheDocument()
      expect(useAppStore.getState().config.custom_scenes).toEqual([existing])
      expect(duplicate).toBeEnabled()
      fireEvent.click(duplicate)
      await waitFor(() => expect(updateConfig).toHaveBeenCalledTimes(2))
      await waitFor(() => expect(useAppStore.getState().savedConfig?.custom_scenes).toHaveLength(2))
      expect(useAppStore.getState().config.custom_scenes[0]).toEqual(existing)
    },
  )

  it('activates an existing custom scene through ID-only IPC without replacing its contents', async () => {
    const config = structuredClone(useAppStore.getState().config)
    const scene = {
      id: 'custom_activate',
      name: 'My custom style',
      description: '',
      prompt_template: 'Preserve my terminology.',
      created_at: '',
      updated_at: '',
    }
    config.custom_scenes = [scene]
    const configEpoch = '11111111-1111-4111-8111-111111111111'
    useAppStore
      .getState()
      .initializeConfigCommit({ configEpoch, revision: 1, saveId: null, config })
    vi.mocked(setActiveScene).mockImplementationOnce(async (sceneId, saveId) => ({
      configEpoch,
      revision: 2,
      saveId,
      config: {
        ...config,
        active_scene: {
          id: sceneId!,
          source: 'custom',
          name: scene.name,
          prompt_template: scene.prompt_template,
        },
      },
    }))
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText(scene.name))
    fireEvent.click(screen.getByText('scenes.activate'))
    await waitFor(() => expect(useAppStore.getState().savedConfig?.active_scene?.id).toBe(scene.id))
    expect(setActiveScene).toHaveBeenCalledExactlyOnceWith(scene.id, expect.any(String))
    expect(useAppStore.getState().savedConfig?.custom_scenes).toEqual([scene])
    expect(updateSceneConfiguration).not.toHaveBeenCalled()
  })

  it('bounds scene editor fields without splitting Unicode characters', () => {
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    for (const { label, limit } of [
      { label: 'scenes.sceneName', limit: 80 },
      { label: 'scenes.sceneDescription', limit: 240 },
      { label: 'scenes.promptTemplate', limit: 4000 },
    ]) {
      const input = screen.getByLabelText(label)
      fireEvent.change(input, { target: { value: `${'a'.repeat(limit - 1)}😀tail` } })
      expect(input).toHaveValue(`${'a'.repeat(limit - 1)}😀`)
      expect(input).not.toHaveAttribute('maxlength')
    }
  })

  it('defers scene field truncation until input method composition finishes', () => {
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep my wording.' },
    })
    for (const { label, limit } of [
      { label: 'scenes.sceneName', limit: 80 },
      { label: 'scenes.sceneDescription', limit: 240 },
      { label: 'scenes.promptTemplate', limit: 4000 },
    ]) {
      const input = screen.getByLabelText(label)
      const composingText = `${'a'.repeat(limit - 1)}中文候选`
      fireEvent.compositionStart(input)
      fireEvent.change(input, { target: { value: composingText } })
      expect(input).toHaveValue(composingText)
      expect(screen.getByText('Save')).toBeDisabled()
      fireEvent.compositionEnd(input)
      expect(input).toHaveValue(`${'a'.repeat(limit - 1)}中`)
      expect(screen.getByText('Save')).toBeEnabled()
    }
  })

  it('persists scene fields through the scene editor', async () => {
    renderSettings()
    clickSidebarItem('settings.scenes')

    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Focused Notes' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep the notes concise.' },
    })
    fireEvent.click(screen.getAllByText('Save')[0])

    await waitFor(() => expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1))
    const persistedConfig = vi.mocked(updateConfig).mock.calls[0][0]
    expect(persistedConfig.custom_scenes.map((scene) => scene.name)).toEqual(['Focused Notes'])
    expect(useAppStore.getState().savedConfig?.custom_scenes).toHaveLength(1)
  })

  it('lets existing users clear a legacy globally active scene', async () => {
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      active_scene: {
        id: 'legacy_scene',
        source: 'custom',
        name: 'Legacy Scene',
        prompt_template: 'Keep using the old scene.',
      },
    })
    seedSavedConfig()

    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByRole('button', { name: 'scenes.clearActive' }))

    await waitFor(() => expect(useAppStore.getState().config.active_scene).toBeNull())
    expect(useAppStore.getState().savedConfig?.active_scene).toBeNull()
  })

  it('keeps the scene editor open when persistence fails', async () => {
    vi.mocked(updateConfig).mockRejectedValueOnce(new Error('disk full'))
    renderSettings()
    clickSidebarItem('settings.scenes')

    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Meeting Notes' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep concise notes.' },
    })
    fireEvent.click(screen.getByText('Save'))

    expect(await screen.findByText('scenes.failedToSave')).toBeInTheDocument()
    expect(screen.getByLabelText('scenes.sceneName')).toHaveValue('Meeting Notes')
    expect(screen.getByLabelText('scenes.promptTemplate')).toHaveValue('Keep concise notes.')
    await waitFor(() => expect(screen.getByText('Save')).toBeEnabled())
    fireEvent.click(screen.getByText('Save'))
    await waitFor(() => expect(screen.queryByLabelText('scenes.sceneName')).toBeNull())
    expect(updateConfig).toHaveBeenCalledTimes(2)
    expect(useAppStore.getState().savedConfig?.custom_scenes[0].name).toBe('Meeting Notes')
  })

  it('does not create duplicate scenes while an editor save is pending', async () => {
    let finishSave: () => void = () => {}
    vi.mocked(updateConfig).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve
      }),
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Single scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Single instructions.' },
    })
    fireEvent.click(screen.getByText('Save'))
    expect(screen.getByText('Save')).toBeDisabled()
    fireEvent.click(screen.getByText('Save'))
    const saveCalls = vi.mocked(updateConfig).mock.calls.length
    await act(async () => finishSave())
    expect(saveCalls).toBe(1)
    expect(useAppStore.getState().config.custom_scenes).toHaveLength(1)
  })

  it('keeps a new editor open when an earlier editor save completes', async () => {
    let finishSave: () => void = () => {}
    vi.mocked(updateConfig).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve
      }),
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'First scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'First instructions.' },
    })
    fireEvent.click(screen.getByText('Save'))
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Second scene' },
    })
    await act(async () => finishSave())
    expect(screen.getByLabelText('scenes.sceneName')).toHaveValue('Second scene')
  })

  it('preserves newer appearance edits when a pending scene save fails', async () => {
    let failSave: (error: Error) => void = () => {}
    vi.mocked(updateConfig).mockReturnValueOnce(
      new Promise<void>((_resolve, reject) => {
        failSave = reject
      }),
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Pending scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Keep concise notes.' },
    })
    fireEvent.click(screen.getByText('Save'))
    act(() => useAppStore.getState().updateConfig({ theme: 'dark' }))
    await act(async () => failSave(new Error('disk full')))
    expect(useAppStore.getState().config.theme).toBe('dark')
    expect(useAppStore.getState().config.custom_scenes).toEqual([])
    expect(screen.getByText('scenes.failedToSave')).toBeInTheDocument()
  })

  it('preserves newer scene edits when an older save succeeds', async () => {
    let finishSave: () => void = () => {}
    vi.mocked(updateConfig).mockReturnValueOnce(
      new Promise<void>((resolve) => {
        finishSave = resolve
      }),
    )
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.newScene'))
    fireEvent.change(screen.getByLabelText('scenes.sceneName'), {
      target: { value: 'Pending scene' },
    })
    fireEvent.change(screen.getByLabelText('scenes.promptTemplate'), {
      target: { value: 'Initial instructions.' },
    })
    fireEvent.click(screen.getByText('Save'))
    const submitted = useAppStore.getState().config.custom_scenes
    act(() =>
      useAppStore.getState().updateConfig({
        custom_scenes: submitted.map((scene) => ({
          ...scene,
          prompt_template: 'Newer instructions.',
        })),
      }),
    )
    await act(async () => finishSave())
    expect(useAppStore.getState().config.custom_scenes[0].prompt_template).toBe(
      'Newer instructions.',
    )
    expect(useAppStore.getState().savedConfig?.custom_scenes[0].prompt_template).toBe(
      'Initial instructions.',
    )
  })

  it('removes family assignments that reference a deleted custom scene', async () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [
        {
          id: 'custom_email',
          name: 'Warm Email',
          description: '',
          prompt_template: 'Use a warm email tone.',
          created_at: '',
          updated_at: '',
        },
      ],
      family_scene_assignments: [{ family: 'email', scene_id: 'custom_email' }],
    })
    seedSavedConfig()

    renderSettings()
    clickSidebarItem('settings.scenes')
    const sceneName = screen
      .getAllByText('Warm Email')
      .find((element) => element.tagName === 'SPAN' && !element.closest('[role="combobox"]'))
    expect(sceneName).toBeDefined()
    fireEvent.click(sceneName!.closest('button')!)
    fireEvent.click(screen.getByText('scenes.delete'))

    expect(screen.getByText('scenes.deleteConfirm')).toBeInTheDocument()
    expect(confirmSpy).not.toHaveBeenCalled()
    const deleteActions = screen.getAllByText('scenes.delete')
    fireEvent.click(deleteActions[deleteActions.length - 1])

    await waitFor(() => expect(useAppStore.getState().config.custom_scenes).toEqual([]))
    expect(useAppStore.getState().config.family_scene_assignments).toEqual([])
  })

  it('exports local scenes as a compact JSON file', async () => {
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [
        {
          id: 'custom_existing',
          name: 'Support Reply',
          description: 'Reply to support tickets',
          prompt_template: 'Write a concise support reply.',
          created_at: '2026-07-01T00:00:00.000Z',
          updated_at: '2026-07-01T00:00:00.000Z',
        },
      ],
    })
    seedSavedConfig()
    const createObjectUrl = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:scene-export')
    const revokeObjectUrl = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {})
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})

    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.click(screen.getByText('scenes.export'))

    expect(createObjectUrl).toHaveBeenCalledTimes(1)
    expect(click).toHaveBeenCalledTimes(1)

    createObjectUrl.mockRestore()
    revokeObjectUrl.mockRestore()
    click.mockRestore()
  })

  it('rejects oversized scene files before reading or saving them', async () => {
    const file = new File([], 'oversized-scenes.json', { type: 'application/json' })
    const read = vi.fn().mockResolvedValue('{}')
    Object.defineProperty(file, 'size', { value: 5 * 1024 * 1024 + 1 })
    Object.defineProperty(file, 'text', { value: read })
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.change(screen.getByLabelText('scenes.import'), {
      target: { files: [file] },
    })
    await waitFor(() => expect(screen.getByText('scenes.importFailed')).toBeInTheDocument())
    expect(read).not.toHaveBeenCalled()
    expect(updateConfig).not.toHaveBeenCalled()
  })

  it('does not save an import after leaving the scenes pane', async () => {
    let finishRead: (value: string) => void = () => {}
    const file = new File([], 'delayed-scenes.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', {
      value: () =>
        new Promise<string>((resolve) => {
          finishRead = resolve
        }),
    })
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.change(screen.getByLabelText('scenes.import'), {
      target: { files: [file] },
    })
    clickSidebarItem('settings.general')
    await act(async () =>
      finishRead(
        JSON.stringify({
          version: 1,
          scenes: [{ id: 'imported', name: 'Imported', promptTemplate: 'Imported prompt' }],
        }),
      ),
    )
    expect(updateConfig).not.toHaveBeenCalled()
    expect(useAppStore.getState().config.custom_scenes).toEqual([])
  })

  it('uses only the latest file selection when reads finish out of order', async () => {
    let finishOlder: (value: string) => void = () => {}
    const older = new File([], 'older.json', { type: 'application/json' })
    Object.defineProperty(older, 'text', {
      value: () =>
        new Promise<string>((resolve) => {
          finishOlder = resolve
        }),
    })
    const newer = new File([], 'newer.json', { type: 'application/json' })
    Object.defineProperty(newer, 'text', {
      value: () =>
        Promise.resolve(
          JSON.stringify({
            version: 1,
            scenes: [{ id: 'newer', name: 'Newer', promptTemplate: 'Newer prompt' }],
          }),
        ),
    })
    renderSettings()
    clickSidebarItem('settings.scenes')
    const input = screen.getByLabelText('scenes.import')
    fireEvent.change(input, { target: { files: [older] } })
    fireEvent.change(input, { target: { files: [newer] } })
    await waitFor(() => expect(updateConfig).toHaveBeenCalledTimes(1))
    await act(async () =>
      finishOlder(
        JSON.stringify({
          version: 1,
          scenes: [{ id: 'older', name: 'Older', promptTemplate: 'Older prompt' }],
        }),
      ),
    )
    expect(updateConfig).toHaveBeenCalledTimes(1)
    expect(useAppStore.getState().config.custom_scenes.map((scene) => scene.id)).toEqual(['newer'])
  })

  it('preserves scenes created while an import file is still being read', async () => {
    let finishRead: (value: string) => void = () => {}
    const file = new File([], 'delayed-scenes.json', { type: 'application/json' })
    Object.defineProperty(file, 'text', {
      value: () =>
        new Promise<string>((resolve) => {
          finishRead = resolve
        }),
    })
    renderSettings()
    clickSidebarItem('settings.scenes')
    fireEvent.change(screen.getByLabelText('scenes.import'), {
      target: { files: [file] },
    })
    act(() => {
      useAppStore.getState().updateConfig({
        custom_scenes: [
          {
            id: 'created-during-read',
            name: 'New scene',
            description: '',
            prompt_template: 'Keep this edit.',
            created_at: '',
            updated_at: '',
          },
        ],
      })
    })
    await act(async () =>
      finishRead(
        JSON.stringify({
          version: 1,
          scenes: [{ id: 'imported', name: 'Imported', promptTemplate: 'Imported prompt' }],
        }),
      ),
    )
    await waitFor(() => expect(updateConfig).toHaveBeenCalledTimes(1))
    expect(useAppStore.getState().config.custom_scenes.map((scene) => scene.id)).toEqual([
      'created-during-read',
      'imported',
    ])
  })

  it('imports local scenes from JSON without overwriting existing ids', async () => {
    useAppStore.getState().setConfig({
      ...useAppStore.getState().config,
      custom_scenes: [
        {
          id: 'custom_existing',
          name: 'Existing',
          description: '',
          prompt_template: 'Keep as-is.',
          created_at: '2026-07-01T00:00:00.000Z',
          updated_at: '2026-07-01T00:00:00.000Z',
        },
      ],
    })
    seedSavedConfig()

    renderSettings()
    clickSidebarItem('settings.scenes')

    const file = new File(
      [
        JSON.stringify({
          version: 1,
          scenes: [
            {
              id: 'custom_existing',
              name: 'Imported',
              description: 'Imported scene',
              promptTemplate: 'Rewrite as a crisp note.',
            },
          ],
        }),
      ],
      'scenes.json',
      { type: 'application/json' },
    )

    fireEvent.change(screen.getByLabelText('scenes.import'), {
      target: { files: [file] },
    })

    await waitFor(() => {
      expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1)
    })

    const { config, savedConfig } = useAppStore.getState()
    expect(config.custom_scenes).toHaveLength(2)
    expect(config.custom_scenes[0].id).toBe('custom_existing')
    expect(config.custom_scenes[1].id).not.toBe('custom_existing')
    expect(config.custom_scenes[1].name).toBe('Imported')
    expect(savedConfig?.custom_scenes).toHaveLength(2)
    expect(screen.queryByText('settings.unsavedChanges')).toBeNull()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 2. 动画结构 — AnimatePresence wrapper 正常渲染
// ─────────────────────────────────────────────────────────────────────────────
describe('Settings 动画结构', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
  })

  it('renders the active pane content', () => {
    renderSettings()
    expect(screen.getByText('settings.hotkey')).toBeDefined()
  })

  it('切换 tab 后 pane 内容正常更新（无卡死）', () => {
    renderSettings()
    clickSidebarItem('settings.speechRecognition')
    // 仅断言组件没有崩溃，DOM 还在
    expect(document.body).toBeDefined()
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 3. appStore.llmModels — store 层测试
// ─────────────────────────────────────────────────────────────────────────────
describe('appStore.llmModels', () => {
  beforeEach(() => {
    resetStore()
  })

  it('初始值为空数组', () => {
    expect(useAppStore.getState().llmModels).toEqual([])
  })

  it('setLlmModels 正确更新 store', () => {
    useAppStore.getState().setLlmModels(['model-a', 'model-b'])
    expect(useAppStore.getState().llmModels).toEqual(['model-a', 'model-b'])
  })

  it('setLlmModels([]) 可以清空缓存', () => {
    useAppStore.getState().setLlmModels(['model-a'])
    useAppStore.getState().setLlmModels([])
    expect(useAppStore.getState().llmModels).toHaveLength(0)
  })

  it('store 中的 llmModels 不随组件卸载而丢失', () => {
    useAppStore.getState().setLlmModels(['gpt-4o', 'claude-3'])
    // 模拟"切走再切回"：zustand store 不依赖组件生命周期
    const { unmount } = render(<div />)
    unmount()
    expect(useAppStore.getState().llmModels).toEqual(['gpt-4o', 'claude-3'])
  })

  it('setLlmModels 替换而不是合并', () => {
    useAppStore.getState().setLlmModels(['a', 'b', 'c'])
    useAppStore.getState().setLlmModels(['x'])
    expect(useAppStore.getState().llmModels).toEqual(['x'])
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 4. LlmPane — provider 切换时清空 models 缓存
// ─────────────────────────────────────────────────────────────────────────────
describe('LlmPane provider 切换清空 models', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
  })

  it('切换 provider 时 store 中的 llmModels 被清空', async () => {
    useAppStore.getState().setLlmModels(['model-x', 'model-y'])

    renderSettings()
    clickSidebarItem('settings.aiPolish')

    // The Models tab stacks STT above AI Polish; use the AI Polish section's provider select.
    const llmSection = screen.getByRole('region', { name: 'modelsPage.aiModel' })
    const providerSelect = within(llmSection).getAllByRole('combobox')[0]

    // The seeded provider may already be OpenAI; pick a different one so the change fires.
    const next = providerSelect.getAttribute('data-value') === 'openai' ? 'claude' : 'openai'
    chooseOption(providerSelect, next)

    expect(useAppStore.getState().llmModels).toEqual([])
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 5. LlmPane useEffect — 已有缓存时不重复 fetch
// ─────────────────────────────────────────────────────────────────────────────
describe('LlmPane models 缓存：已有缓存时跳过 fetch', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.clearAllMocks()
  })

  it('llmModels 已有内容时不触发 fetchLlmModels', async () => {
    const { fetchLlmModels } = await import('../../../lib/tauri')
    const mockFetch = vi.mocked(fetchLlmModels)
    mockFetch.mockClear()

    useAppStore.getState().updateConfig({
      llm_api_key: 'sk-test',
      llm_base_url: 'https://api.openai.com/v1',
      llm_provider: 'openai',
    })
    useAppStore.getState().setLlmModels(['cached-model'])

    renderSettings()
    clickSidebarItem('settings.aiPolish')

    await act(async () => {
      vi.runAllTimers()
    })

    expect(mockFetch).not.toHaveBeenCalled()
  })

  it('llmModels 为空且有 api key/url 时触发 fetchLlmModels', async () => {
    const { fetchLlmModels } = await import('../../../lib/tauri')
    const mockFetch = vi.mocked(fetchLlmModels)
    mockFetch.mockClear()

    useAppStore.getState().setLlmModels([])
    useAppStore.getState().updateConfig({
      llm_api_key: 'sk-test',
      llm_base_url: 'https://api.openai.com/v1',
      llm_provider: 'openai',
    })

    renderSettings()
    clickSidebarItem('settings.aiPolish')

    // runAllTimersAsync 同时推进 fake timer 并 flush 所有 pending microtasks/promises
    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(mockFetch).toHaveBeenCalledTimes(1)
  })

  it('fetchLlmModels 完成后 store 中 llmModels 被更新', async () => {
    const { fetchLlmModels } = await import('../../../lib/tauri')
    vi.mocked(fetchLlmModels).mockResolvedValue(['gpt-4o', 'gpt-3.5-turbo'])

    useAppStore.getState().setLlmModels([])
    useAppStore.getState().updateConfig({
      llm_api_key: 'sk-test',
      llm_base_url: 'https://api.openai.com/v1',
      llm_provider: 'openai',
    })

    renderSettings()
    clickSidebarItem('settings.aiPolish')

    await act(async () => {
      await vi.runAllTimersAsync()
    })

    expect(useAppStore.getState().llmModels).toEqual(['gpt-4o', 'gpt-3.5-turbo'])
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 6. Autosave — edits persist automatically and roll back to backend truth on failure
// ─────────────────────────────────────────────────────────────────────────────
describe('Settings autosave', () => {
  beforeEach(() => {
    resetStore()
    seedSavedConfig()
    vi.mocked(updateConfig).mockReset()
    vi.mocked(updateConfig).mockResolvedValue(undefined)
    vi.mocked(getConfig).mockReset()
    vi.mocked(getConfig).mockResolvedValue(useAppStore.getState().config)
    vi.mocked(getHotkeyRegistrationError).mockReset()
    vi.mocked(getHotkeyRegistrationError).mockResolvedValue(null)
    vi.mocked(setAutoStart).mockReset()
    vi.mocked(setAutoStart).mockResolvedValue(undefined)
    vi.mocked(toast).mockClear()
  })

  it('does not label an unverified draft as persisted on mount', () => {
    useAppStore.setState({ savedConfig: null })
    useAppStore.getState().updateConfig({ theme: 'dark' })
    const draft = useAppStore.getState().config
    renderSettings()
    expect(useAppStore.getState().savedConfig).toBeNull()
    expect(useAppStore.getState().config).toBe(draft)
    expect(updateConfig).not.toHaveBeenCalled()
  })

  it('does not save when nothing changed', async () => {
    renderSettings()
    await new Promise((resolve) => setTimeout(resolve, 500))
    expect(vi.mocked(updateConfig)).not.toHaveBeenCalled()
    expect(screen.queryByText('Unsaved changes')).toBeNull()
  })

  it('persists a changed setting and marks it saved', async () => {
    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ theme: 'dark' })
    })
    await waitFor(() => expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1))
    expect(vi.mocked(updateConfig).mock.calls[0][0].theme).toBe('dark')
    await waitFor(() => expect(useAppStore.getState().savedConfig?.theme).toBe('dark'))
  })

  it('coalesces rapid edits into one save', async () => {
    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ theme: 'dark' })
      useAppStore.getState().updateConfig({ theme: 'light' })
    })
    await waitFor(() => expect(vi.mocked(updateConfig)).toHaveBeenCalledTimes(1))
    expect(vi.mocked(updateConfig).mock.calls[0][0].theme).toBe('light')
  })

  it('persisted capsule visibility patch does not erase unrelated edits', async () => {
    renderSettings()

    act(() => {
      useAppStore.getState().updateConfig({ theme: 'dark' })
      useAppStore.getState().applyPersistedConfigPatch({ capsule_auto_hide: true })
    })

    expect(useAppStore.getState().config.theme).toBe('dark')
    expect(useAppStore.getState().config.capsule_auto_hide).toBe(true)
  })

  it('保存失败后从后端配置恢复，避免 UI 与 backend 分叉', async () => {
    const backendConfig = {
      ...useAppStore.getState().config,
      theme: 'system' as const,
    }
    vi.mocked(updateConfig).mockRejectedValueOnce(new Error('Shortcut registration failed'))
    vi.mocked(getConfig).mockResolvedValueOnce(backendConfig)

    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ theme: 'dark' })
    })

    await waitFor(() => {
      expect(vi.mocked(getConfig)).toHaveBeenCalledTimes(1)
    })
    await waitFor(() => expect(useAppStore.getState().config.theme).toBe('system'))
    expect(useAppStore.getState().savedConfig?.theme).toBe('system')
    expect(toast).toHaveBeenCalledWith('Shortcut registration failed', 'error')
  })

  it('保存失败后刷新后端 hotkey 注册错误状态', async () => {
    const backendConfig = {
      ...useAppStore.getState().config,
      hotkey: 'Ctrl+/',
    }
    vi.mocked(updateConfig).mockRejectedValueOnce(new Error('Shortcut registration failed'))
    vi.mocked(getConfig).mockResolvedValueOnce(backendConfig)
    vi.mocked(getHotkeyRegistrationError).mockResolvedValueOnce('Shortcut registration failed')

    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ hotkey: 'Ctrl+Shift+;' })
    })

    await waitFor(() => {
      expect(useAppStore.getState().hotkeyRegistrationError).toBe('Shortcut registration failed')
    })
  })

  it('开机启动系统设置失败时不保存 config，并恢复后端真值', async () => {
    const backendConfig = {
      ...useAppStore.getState().config,
      auto_start: true,
    }
    vi.mocked(setAutoStart).mockRejectedValueOnce(new Error('Login item failed'))
    vi.mocked(getConfig).mockResolvedValueOnce(backendConfig)

    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ auto_start: false })
    })

    await waitFor(() => {
      expect(vi.mocked(setAutoStart)).toHaveBeenCalledWith(false)
    })
    await waitFor(() => expect(useAppStore.getState().config.auto_start).toBe(true))
    expect(vi.mocked(updateConfig)).not.toHaveBeenCalled()
    expect(useAppStore.getState().savedConfig?.auto_start).toBe(true)
    expect(toast).toHaveBeenCalledWith('Login item failed', 'error')
  })

  it('config 保存失败时回滚已应用的开机启动系统设置', async () => {
    const backendConfig = {
      ...useAppStore.getState().config,
      auto_start: true,
    }
    vi.mocked(updateConfig).mockRejectedValueOnce(new Error('Shortcut registration failed'))
    vi.mocked(getConfig).mockResolvedValueOnce(backendConfig)

    renderSettings()
    act(() => {
      useAppStore.getState().updateConfig({ auto_start: false })
    })

    await waitFor(() => {
      expect(vi.mocked(setAutoStart).mock.calls).toEqual([[false], [true]])
    })
    await waitFor(() => expect(useAppStore.getState().config.auto_start).toBe(true))
    expect(useAppStore.getState().savedConfig?.auto_start).toBe(true)
    expect(toast).toHaveBeenCalledWith('Shortcut registration failed', 'error')
  })
})

// ─────────────────────────────────────────────────────────────────────────────
// 7. appStore getInitialState — llmModels 包含在初始状态中
// ─────────────────────────────────────────────────────────────────────────────
describe('appStore getInitialState 包含 llmModels', () => {
  it('getInitialState().llmModels 为空数组', () => {
    const initial = useAppStore.getInitialState()
    expect(initial.llmModels).toEqual([])
  })

  it('setState(getInitialState()) 后 llmModels 恢复为空', () => {
    useAppStore.getState().setLlmModels(['stale-model'])
    useAppStore.setState(useAppStore.getInitialState())
    expect(useAppStore.getState().llmModels).toEqual([])
  })

  it('getInitialState 不改变 llmModels 以外的字段', () => {
    const initial = useAppStore.getInitialState()
    expect(initial.config.hotkey).toBe('Ctrl+/')
    expect(initial.pipelineState).toBe('idle')
    expect(initial.dictionary).toEqual([])
  })
})
