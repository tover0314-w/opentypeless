import { beforeEach, expect, it, vi } from 'vitest'
import { useAppStore } from '../../stores/appStore'
import { saveScenePrompt, testScenePrompt, SYSTEM_SCENE_PROMPTS } from '../scenePromptService'
import { updateConfig, updateSceneConfiguration, previewSceneText } from '../tauri'
import i18n from '../../i18n'

vi.mock('../tauri', () => ({
  updateConfig: vi.fn(),
  updateSceneConfiguration: vi.fn(),
  previewSceneText: vi.fn(),
}))

beforeEach(async () => {
  await i18n.changeLanguage('zh')
  vi.clearAllMocks()
  useAppStore.setState({ configCommit: null, savedConfig: null })
  useAppStore.getState().setConfig({
    ...useAppStore.getState().config,
    system_scene_overrides: [],
  })
})

it('saves a scene override into the existing configuration without altering other fields', async () => {
  const provider = useAppStore.getState().config.llm_provider
  await saveScenePrompt('system_work_chat', 'Keep messages concise.')
  expect(updateConfig).toHaveBeenCalledWith(
    expect.objectContaining({
      llm_provider: provider,
      system_scene_overrides: [
        { id: 'system_work_chat', prompt_template: 'Keep messages concise.' },
      ],
    }),
  )
  expect(useAppStore.getState().savedConfig?.system_scene_overrides).toHaveLength(1)
  await saveScenePrompt('system_work_chat', null)
  expect(useAppStore.getState().config.system_scene_overrides).toEqual([])
})

it('does not show an unsuccessful save as persisted', async () => {
  vi.mocked(updateConfig).mockRejectedValueOnce(new Error('save failed'))
  await expect(saveScenePrompt('system_work_chat', 'Keep messages concise.')).rejects.toThrow()
  expect(useAppStore.getState().config.system_scene_overrides).toEqual([])
})

it('rejects empty prompts and empty test inputs before calling the model', async () => {
  await expect(saveScenePrompt('system_work_chat', ' ')).rejects.toThrow()
  await expect(testScenePrompt('system_work_chat', ' ', 'Keep messages concise.')).rejects.toThrow()
})

it('validates versioned save receipts before applying configuration', async () => {
  const config = useAppStore.getState().config
  const commit = {
    configEpoch: '11111111-1111-4111-8111-111111111111',
    revision: 1,
    saveId: null,
    config,
  }
  useAppStore.setState({ configCommit: commit, savedConfig: config })
  vi.mocked(updateSceneConfiguration).mockResolvedValueOnce({
    ...commit,
    revision: 2,
    saveId: '22222222-2222-4222-8222-222222222222',
  })
  await expect(saveScenePrompt('system_work_chat', 'New prompt.')).rejects.toThrow('回执无效')
  expect(useAppStore.getState().config.system_scene_overrides).toEqual([])
})

it('passes only the explicitly submitted text and prompt to the native test', async () => {
  vi.mocked(previewSceneText).mockResolvedValueOnce({
    text: 'Output',
    provider: 'ollama',
    model: 'local',
    elapsedMs: 10,
  })
  await testScenePrompt('system_work_chat', 'Input', 'Prompt')
  expect(previewSceneText).toHaveBeenCalledWith('system_work_chat', 'Input', 'Prompt')
})

it('preserves HTTP status for diagnosis without exposing provider response content', async () => {
  vi.mocked(previewSceneText).mockRejectedValueOnce('API error (402): private response content')
  await expect(testScenePrompt('system_work_chat', 'Input', 'Prompt')).rejects.toThrow('HTTP 402')
  vi.mocked(previewSceneText).mockRejectedValueOnce('API error (401): secret-token-value')
  try {
    await testScenePrompt('system_work_chat', 'Input', 'Prompt')
  } catch (error) {
    expect(String(error)).toContain('HTTP 401')
    expect(String(error)).not.toContain('secret-token-value')
  }
})

it('distinguishes missing credentials from provider errors', async () => {
  vi.mocked(previewSceneText).mockRejectedValueOnce(
    'Configure the language model credential before trying this scene',
  )
  await expect(testScenePrompt('system_work_chat', 'Input', 'Prompt')).rejects.toThrow(
    'credential_missing',
  )
})

it('shows rate limits as temporary limits rather than configuration failures', async () => {
  vi.mocked(previewSceneText).mockRejectedValueOnce('API error 429: private response')
  await expect(testScenePrompt('system_work_chat', 'Input', 'Prompt')).rejects.toThrow(
    '请求暂时受限，请稍后再试',
  )
})

it('saves each of the nine scenes independently and rejects unknown scene ids', async () => {
  for (const sceneId of Object.keys(SYSTEM_SCENE_PROMPTS)) {
    await saveScenePrompt(sceneId, `Custom ${sceneId}`)
  }
  expect(useAppStore.getState().config.system_scene_overrides).toHaveLength(9)
  await saveScenePrompt('system_email', null)
  expect(useAppStore.getState().config.system_scene_overrides).toHaveLength(8)
  expect(
    useAppStore
      .getState()
      .config.system_scene_overrides.find((scene) => scene.id === 'system_work_chat')
      ?.prompt_template,
  ).toBe('Custom system_work_chat')
  await expect(saveScenePrompt('unknown', 'Prompt')).rejects.toThrow('未知场景')
})
