import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, RotateCcw } from 'lucide-react'
import { AppLogo } from './AppLogo'
import { PageContainer, PageHeader } from './shared/Page'
import { SettingsRow } from './Settings/shared/SettingsRow'
import { PersonalizationSettings } from './PersonalizationSettings'
import { Toggle } from './Settings/shared/Toggle'
import type { ContextFamily } from '../stores/appStore'
import { useAppStore } from '../stores/appStore'
import { ScenePromptPanel } from './ScenePromptPanel'
import { SceneReferencePreview } from './SceneReferencePreview'
import { SYSTEM_SCENE_PROMPTS, saveScenePrompt, testScenePrompt } from '../lib/scenePromptService'
import { enqueueConfigSave } from './Settings/shared/useAutoSaveConfig'

const scenes: {
  title: string
  family: ContextFamily
  apps: { name: string; key: string }[]
  description: string
}[] = [
  {
    title: '邮件',
    family: 'email',
    apps: [
      { name: 'Gmail', key: 'gmail' },
      { name: 'Apple Mail', key: 'apple-mail' },
    ],
    description: '整理段落和措辞，不自动补充称呼与落款。',
  },
  {
    title: '工作沟通',
    family: 'work_chat',
    apps: [
      { name: 'Slack', key: 'slack' },
      { name: 'Lark', key: 'lark' },
    ],
    description: '清楚直接，保留原来的语气，避免过度客套。',
  },
  {
    title: '日常聊天',
    family: 'personal_chat',
    apps: [
      { name: 'WeChat', key: 'wechat' },
      { name: 'WhatsApp', key: 'whatsapp' },
    ],
    description: '清理重复和停顿，不把日常消息改成正式文案。',
  },
  {
    title: '文档与笔记',
    family: 'document',
    apps: [
      { name: 'Google Docs', key: 'google-docs' },
      { name: 'Notion', key: 'notion' },
    ],
    description: '按内容分段，保留你说出的信息和顺序。',
  },
  {
    title: '任务与需求',
    family: 'project_management',
    apps: [
      { name: 'Linear', key: 'linear' },
      { name: 'Jira', key: 'jira' },
    ],
    description: '明确目标和边界，不替你添加需求。',
  },
  {
    title: '代码协作',
    family: 'developer_collaboration',
    apps: [
      { name: 'GitHub', key: 'github' },
      { name: 'GitLab', key: 'gitlab' },
    ],
    description: '保留技术术语，清楚描述问题和修改建议。',
  },
  {
    title: '开发需求',
    family: 'prompt_or_code',
    apps: [
      { name: 'Cursor', key: 'cursor' },
      { name: 'VS Code', key: 'vscode' },
    ],
    description: '整理目标和修改边界，不替你补充实现细节。',
  },
  {
    title: '客户回复',
    family: 'support',
    apps: [
      { name: 'Zendesk', key: 'zendesk' },
      { name: 'Intercom', key: 'intercom' },
    ],
    description: '表达清楚，不添加未经确认的承诺。',
  },
  {
    title: '社交发布',
    family: 'social',
    apps: [
      { name: 'X', key: 'x' },
      { name: 'LinkedIn', key: 'linkedin' },
    ],
    description: '保留个人表达，不自动加标签、表情或宣传语。',
  },
]

export function PersonalizationPage({ browserPreview = false }: { browserPreview?: boolean }) {
  const { t, i18n } = useTranslation()
  const config = useAppStore((state) => state.config)
  const updateConfig = useAppStore((state) => state.updateConfig)
  const sceneOverrides = useAppStore((state) => state.config.system_scene_overrides)
  const [previewPrompts, setPreviewPrompts] = useState<Record<string, string>>({})
  const [automatic, setAutomatic] = useState(true)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [editing, setEditing] = useState<string | null>(null)
  const [enabled, setEnabled] = useState(scenes.map((scene) => scene.title))
  const sceneAutomatic = browserPreview ? automatic : config.context_adaptation_enabled

  const reset = () => {
    setAutomatic(true)
    setEnabled(scenes.map((scene) => scene.title))
    setExpanded(null)
    setEditing(null)
  }

  return (
    <PageContainer>
      <div className="personalization-config">
        <PageHeader title={t('nav.personalization')} />
        <PersonalizationSettings browserPreview={browserPreview} />

        <section aria-label={t('personalization.scenes')} className="mb-6">
          <div className="mb-4">
            <SettingsRow title={t('personalization.automatic')}>
              <div className="flex justify-end">
                <Toggle
                  checked={sceneAutomatic}
                  onChange={(checked) =>
                    browserPreview
                      ? setAutomatic(checked)
                      : updateConfig({ context_adaptation_enabled: checked })
                  }
                  ariaLabel={t('personalization.automatic')}
                />
              </div>
            </SettingsRow>
          </div>
          <ul
            aria-label={t('personalization.sceneList')}
            className="m-0 list-none overflow-hidden rounded-[16px] border border-border-thin divide-y divide-border-thin p-0"
          >
            {scenes.map((scene, index) => {
              const sceneTitle = i18n.language.startsWith('zh')
                ? scene.title
                : t(`scenes.systemModes.${scene.family}`)
              const open = expanded === scene.title
              const sceneId = `system_${scene.family}`
              const defaultPrompt = SYSTEM_SCENE_PROMPTS[sceneId]
              return (
                <li key={scene.title}>
                  <div className="flex items-center gap-3 pr-5">
                    <button
                      type="button"
                      aria-label={sceneTitle}
                      aria-expanded={open}
                      aria-controls={`scene-detail-${index}`}
                      onClick={() => {
                        setExpanded(open ? null : scene.title)
                        setEditing(null)
                      }}
                      className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 px-5 py-4 text-left transition-colors hover:bg-fill-hover focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent"
                    >
                      <span className="flex shrink-0 gap-1">
                        {scene.apps.map((app) => (
                          <span
                            key={app.key}
                            role="img"
                            aria-label={app.name}
                            className="grid h-7 w-7 place-items-center rounded-[6px] bg-bg-tertiary/70"
                          >
                            <AppLogo iconKey={app.key} family={scene.family} />
                          </span>
                        ))}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[14px] font-medium leading-5">
                          {sceneTitle}
                        </span>
                        <span className="mt-1 block text-[12px] leading-5 text-text-tertiary">
                          {scene.apps.map((app) => app.name).join(' / ')}
                        </span>
                      </span>
                      <ChevronDown
                        size={14}
                        className={`shrink-0 text-text-tertiary ${open ? 'rotate-180' : ''}`}
                      />
                    </button>
                    <button
                      type="button"
                      aria-label={`${t('personalization.edit')}${sceneTitle}`}
                      onClick={() => {
                        setExpanded(scene.title)
                        setEditing(editing === scene.title ? null : scene.title)
                      }}
                      className="btn-ghost h-8 shrink-0 cursor-pointer px-2 text-[13px]"
                    >
                      {editing === scene.title
                        ? t('personalization.collapseEdit')
                        : t('personalization.edit')}
                    </button>
                    <Toggle
                      checked={
                        browserPreview
                          ? enabled.includes(scene.title)
                          : !config.personalization.disabled_families.includes(scene.family)
                      }
                      disabled={!sceneAutomatic}
                      ariaLabel={t('personalization.sceneEnabled', { scene: sceneTitle })}
                      onChange={(checked) =>
                        browserPreview
                          ? setEnabled((previous) =>
                              checked
                                ? [...previous, scene.title]
                                : previous.filter((title) => title !== scene.title),
                            )
                          : updateConfig({
                              personalization: {
                                ...config.personalization,
                                disabled_families: checked
                                  ? config.personalization.disabled_families.filter(
                                      (family) => family !== scene.family,
                                    )
                                  : [...config.personalization.disabled_families, scene.family],
                              },
                            })
                      }
                    />
                  </div>
                  {open && (
                    <div
                      id={`scene-detail-${index}`}
                      className="border-t border-border-thin bg-fill-thin px-5 py-4"
                    >
                      <SceneReferencePreview family={scene.family} />
                      <button
                        type="button"
                        aria-expanded={editing === scene.title}
                        onClick={() => setEditing(editing === scene.title ? null : scene.title)}
                        className="mt-3 flex min-h-9 w-full cursor-pointer items-center justify-between text-left text-[13px] text-text-secondary hover:text-text-primary"
                      >
                        {t('personalization.editRules')}
                        <ChevronDown
                          size={14}
                          className={editing === scene.title ? 'rotate-180' : ''}
                        />
                      </button>
                      {editing === scene.title && (
                        <div className="mt-3 border-t border-border-thin pt-4">
                          <ScenePromptPanel
                            key={sceneId}
                            sceneTitle={sceneTitle}
                            initialPrompt={
                              browserPreview
                                ? (previewPrompts[sceneId] ?? defaultPrompt)
                                : (sceneOverrides.find((override) => override.id === sceneId)
                                    ?.prompt_template ?? defaultPrompt)
                            }
                            defaultPrompt={defaultPrompt}
                            onSave={
                              browserPreview
                                ? async (prompt) => {
                                    setPreviewPrompts((previous) => ({
                                      ...previous,
                                      [sceneId]: prompt ?? defaultPrompt,
                                    }))
                                  }
                                : async (prompt) => {
                                    if (!(await enqueueConfigSave())) {
                                      throw new Error(t('personalization.saveFailed'))
                                    }
                                    await saveScenePrompt(sceneId, prompt)
                                  }
                            }
                            onTest={
                              browserPreview
                                ? undefined
                                : async (text, prompt) => {
                                    if (!(await enqueueConfigSave())) {
                                      throw new Error(t('personalization.saveFailed'))
                                    }
                                    return testScenePrompt(sceneId, text, prompt)
                                  }
                            }
                          />
                        </div>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        </section>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-thin pt-4 text-[12px] text-text-tertiary">
          <span>
            {browserPreview
              ? t('personalization.previewNotice')
              : t('personalization.productionNotice')}
          </span>
          {browserPreview && (
            <button
              type="button"
              onClick={reset}
              className="btn-ghost inline-flex min-h-8 cursor-pointer items-center gap-1.5 px-2 text-text-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <RotateCcw size={12} />
              {t('scenes.resetSystemScene')}
            </button>
          )}
        </div>
      </div>
    </PageContainer>
  )
}
