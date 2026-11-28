import { useAppStore } from '../stores/appStore'
import { ConfigCommitCursor } from './configCommit'
import { isAppConfigSnapshot } from './appConfigSnapshot'
import { pendingConfigSaves } from './configSaveRegistry'
import { updateConfig, updateSceneConfiguration, previewSceneText } from './tauri'
import i18n from '../i18n'
import { scenePreviewErrorCode, scenePreviewErrorMessageKey } from './scenePreviewError'

class ScenePreviewFailure extends Error {
  readonly cause: unknown

  constructor(message: string, cause: unknown) {
    super(message)
    this.cause = cause
  }
}

export const WORK_CHAT_DEFAULT_PROMPT =
  'Work chat system mode: keep it casual and concise. Use short sentences or simple line breaks when helpful. No greeting or sign-off.'

export const SYSTEM_SCENE_PROMPTS: Readonly<Record<string, string>> = {
  system_email:
    'Email system mode: produce an email body when there is enough content. Use a greeting when the recipient is spoken, concise body paragraphs, and a light closing when appropriate. Do not generate a subject unless explicitly requested.',
  system_work_chat: WORK_CHAT_DEFAULT_PROMPT,
  system_personal_chat:
    "Personal chat system mode: keep the user's casual voice and short-message rhythm; do not turn it into business writing.",
  system_document:
    'Document system mode: use coherent paragraphs. Use short headings or bullet points when the spoken structure has sections, takeaways, or multiple items.',
  system_project_management:
    'Project update system mode: format as a compact update with bullets for progress, blockers, and next steps when spoken. Do not invent owners, deadlines, or ticket fields.',
  system_developer_collaboration:
    'Engineering note system mode: format as a concise review or engineering note. Use bullets for issue, impact, and suggestion when helpful. Preserve technical identifiers exactly.',
  system_prompt_or_code:
    'Prompt/code system mode: make the spoken request explicit and usable. Use compact bullets for goal, constraints, and output shape when implied, but never invent code or unstated requirements.',
  system_support:
    'Support reply system mode: write a clear, empathetic reply. Use short paragraphs or numbered steps when next actions are spoken. Do not invent policy, refund, or resolution claims.',
  system_social:
    "Social post system mode: keep the user's voice and make it readable as a short post. No hashtags, emoji, or calls to action unless spoken.",
}

export async function saveScenePrompt(sceneId: string, prompt: string | null): Promise<void> {
  if (!Object.prototype.hasOwnProperty.call(SYSTEM_SCENE_PROMPTS, sceneId))
    throw new Error(i18n.t('personalization.invalidScene'))
  if (prompt !== null && (!prompt.trim() || [...prompt].length > 4000)) {
    throw new Error(i18n.t('personalization.invalidPrompt'))
  }
  const state = useAppStore.getState()
  const baseline = state.savedConfig ?? state.config
  const overrides = baseline.system_scene_overrides.filter((scene) => scene.id !== sceneId)
  if (prompt !== null) overrides.push({ id: sceneId, prompt_template: prompt.trim() })
  const desired = { ...baseline, system_scene_overrides: overrides }
  const saveId = crypto.randomUUID()
  if (state.configCommit !== null) {
    pendingConfigSaves.register(saveId, desired)
    try {
      const commit = await updateSceneConfiguration(baseline, desired, saveId)
      const cursor = new ConfigCommitCursor(isAppConfigSnapshot)
      if (!cursor.initialize(commit) || cursor.snapshot?.saveId !== saveId) {
        throw new Error(i18n.t('personalization.invalidReceipt'))
      }
      const disposition = useAppStore.getState().applyConfigCommit(commit)
      if (disposition !== 'accepted' && disposition !== 'duplicate') {
        throw new Error(i18n.t('personalization.conflict'))
      }
    } finally {
      pendingConfigSaves.retire(saveId)
    }
    return
  }
  await updateConfig(desired)
  if (useAppStore.getState().configCommit !== null) {
    throw new Error(i18n.t('personalization.conflict'))
  }
  useAppStore.getState().setSavedConfig(desired)
  useAppStore.getState().setConfig({
    ...useAppStore.getState().config,
    system_scene_overrides: overrides,
  })
}

export async function testScenePrompt(sceneId: string, text: string, prompt: string) {
  if (!text.trim() || [...text].length > 8000 || !prompt.trim() || [...prompt].length > 4000) {
    throw new Error(i18n.t('personalization.invalidInput'))
  }
  try {
    return await previewSceneText(sceneId, text, prompt)
  } catch (failure) {
    const code = scenePreviewErrorCode(failure)
    throw new ScenePreviewFailure(`${i18n.t(scenePreviewErrorMessageKey(code))} (${code})`, failure)
  }
}
