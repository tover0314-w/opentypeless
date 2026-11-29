import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'
import { Mail, MessageSquare, List, Languages, MessageCircleQuestion } from 'lucide-react'
import type { PracticeOptions } from '../../lib/tauri'

export function PracticeSurface({
  example,
  text,
  complete,
  mode = 'dictate',
  sample = false,
}: {
  example: number
  text: string
  complete: boolean
  mode?: PracticeOptions['mode']
  sample?: boolean
}) {
  const { t, i18n } = useTranslation()
  const chinese = i18n.language.startsWith('zh')
  const Icon =
    mode === 'translate'
      ? Languages
      : mode === 'ask'
        ? MessageCircleQuestion
        : example === 0
          ? MessageSquare
          : example === 1
            ? Mail
            : List
  return (
    <div className="w-full min-w-0 max-w-[440px]">
      <div className="overflow-hidden rounded-[12px] border border-border bg-bg-primary shadow-[0_12px_32px_rgba(0,0,0,0.08)]">
        <header className="relative flex h-11 items-center justify-center border-b border-border bg-fill-thin px-4">
          <div className="absolute left-4 flex gap-[6px]" aria-hidden="true">
            <span className="size-[10px] rounded-full bg-[#ff6058]" />
            <span className="size-[10px] rounded-full bg-[#ffbd2e]" />
            <span className="size-[10px] rounded-full bg-[#28c840]" />
          </div>
          <span className="flex items-center gap-1.5 text-[12px] font-medium text-text-secondary">
            <Icon size={13} aria-hidden="true" />
            {mode !== 'dictate'
              ? t(`home.modes.${mode}.title`)
              : example === 0
                ? t('contextFamilies.work_chat')
                : example === 1
                  ? t('contextFamilies.email')
                  : t('onboarding.test.result')}
          </span>
        </header>
        <div className="flex min-h-[250px] flex-col px-6 py-7">
          <div
            role="textbox"
            aria-readonly="true"
            aria-label={t('onboarding.test.result')}
            className={`flex-1 whitespace-pre-wrap text-[15px] leading-7 ${text ? 'text-text-primary' : 'text-text-tertiary'}`}
          >
            {text ||
              (chinese ? '说完后，文字会出现在这里。' : 'Your text appears here when you finish.')}
          </div>
          <div className="mt-8 flex items-center justify-between border-t border-border pt-3 text-[11px] text-text-tertiary">
            <span>{chinese ? '体验窗口' : 'Practice window'}</span>
            <span>
              {text
                ? sample
                  ? chinese
                    ? '示例结果'
                    : 'Sample output'
                  : t('onboarding.test.result')
                : chinese
                  ? '等待输入'
                  : 'Ready for input'}
            </span>
          </div>
        </div>
      </div>
      {text && complete && (
        <motion.p
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.5 }}
          className="mt-4 text-[14px] text-text-secondary"
        >
          {sample ? (chinese ? '示例结果' : 'Sample output') : t('onboarding.test.result')}
        </motion.p>
      )}
    </div>
  )
}
