import { useTranslation } from 'react-i18next'
import { localizedSceneReference } from '../i18n/personalizationReferences'

const references: Record<string, { source: string; output: string }> = {
  email: {
    source: '小王，那个方案我看了，方向没问题。预算呢还要确认一下，嗯，周五前回复你。',
    output: '小王，方案我看过了，方向没有问题。\n\n预算还需要确认，我会在周五前回复你。',
  },
  work_chat: {
    source: '那个登录按钮点了没反应，嗯，先查一下事件绑定。还有就是别改界面，也别重构其他模块。',
    output: '登录按钮点击后没有反应，先检查事件绑定。\n\n修改范围：不改界面，不重构其他模块。',
  },
  personal_chat: {
    source: '我我大概六点到，那个你先点菜吧，不用等我，不用等我。',
    output: '我大概六点到，你先点菜吧，不用等我。',
  },
  document: {
    source:
      '今天讨论了登录流程，第一呢保留邮箱登录，第二手机号这期不做，第三就是先把错误提示补齐。',
    output: '今天讨论了登录流程：\n1. 保留邮箱登录。\n2. 本期不做手机号登录。\n3. 先补齐错误提示。',
  },
  project_management: {
    source: '登录按钮点了没反应，要修一下点击事件。验收的话就是点了能进入登录页，界面不要改。',
    output:
      '问题：登录按钮点击后没有反应。\n修改范围：修复点击事件，不修改界面。\n验收：点击按钮后能够进入登录页。',
  },
  developer_collaboration: {
    source: '这里 user 可能是空的，那个直接读 user.name 会报错。建议先判空，其他逻辑呢保持不动。',
    output:
      '问题：user 可能为空，直接读取 user.name 会报错。\n建议：先添加空值检查，保持其他逻辑不变。',
  },
  prompt_or_code: {
    source:
      '帮我修一下登录按钮，点了没反应。你先检查事件是不是没绑定，别改样式，也别重构，最后跑一下相关测试。',
    output:
      '目标：修复登录按钮点击后没有反应的问题。\n排查方向：检查事件绑定。\n修改边界：不修改样式，不重构。\n验证：运行相关测试。',
  },
  support: {
    source:
      '这个问题我们收到了，嗯，现在还在排查。你先把错误截图发一下，还有应用版本，后面有进展我们再告诉你。',
    output:
      '我们已收到这个问题，目前仍在排查。\n\n请提供错误截图和应用版本，方便进一步定位。有进展后我们会再告知你。',
  },
  social: {
    source: '今天终于终于做完新版本了。之前那个快捷键的问题修好了，嗯，接下来找几个朋友试试看。',
    output: '今天终于完成了新版本，也修好了之前的快捷键问题。\n\n接下来找几个朋友试试看。',
  },
}

export function SceneReferencePreview({ family }: { family: string }) {
  const { t, i18n } = useTranslation()
  const reference = i18n.language.startsWith('zh')
    ? references[family]
    : localizedSceneReference(i18n.language, family)
  if (!reference) return null
  return (
    <div>
      <div className="grid overflow-hidden rounded-[10px] border border-border-thin bg-bg-primary @min-[640px]:grid-cols-2">
        <div className="p-4">
          <p className="mb-2 text-[12px] text-text-tertiary">{t('personalization.source')}</p>
          <p className="text-[14px] leading-6 text-text-secondary">{reference.source}</p>
        </div>
        <div className="border-t border-border-thin p-4 @min-[640px]:border-l @min-[640px]:border-t-0">
          <p className="mb-2 text-[12px] text-text-tertiary">{t('personalization.output')}</p>
          <p className="whitespace-pre-line text-[14px] leading-6">{reference.output}</p>
        </div>
      </div>
      <p className="mt-2 text-[11px] text-text-tertiary">{t('personalization.reference')}</p>
    </div>
  )
}
