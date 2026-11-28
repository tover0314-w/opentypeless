import { useState } from 'react'
import { createRoot } from 'react-dom/client'
import { I18nextProvider } from 'react-i18next'
import i18n from './i18n'
import './styles/globals.css'
import { mountBrowserOnlyPreview } from './lib/onboardingPreviewBoundary'
import { useAppStore } from './stores/appStore'
import { AccountPage } from './components/AccountPage'
import { AccountStep } from './components/Onboarding/AccountStep'
import { Settings } from './components/Settings'
import { UI_LANGUAGES } from './lib/constants'
import { OnboardingLayout } from './components/Onboarding/OnboardingLayout'
import { MainLayout } from './components/MainLayout'
import { ModelsPage } from './components/ModelsPage'
import { DictionaryPage } from './components/Dictionary'
import { History } from './components/History'
import { AskAnswerCard } from './components/AskPanel/AskAnswerCard'
import { CorrectionsTab } from './components/Dictionary/CorrectionsTab'

function DesktopUiReview() {
  const [page, setPage] = useState<
    | 'account'
    | 'onboarding'
    | 'settings'
    | 'models'
    | 'dictionary'
    | 'history'
    | 'ask'
    | 'corrections'
  >('account')
  const [dark, setDark] = useState(false)
  const [language, setLanguage] = useState('zh')
  const [notice, setNotice] = useState('当前生产组件预览，不是重新设计稿。未连接账户或原生应用。')
  return (
    <I18nextProvider i18n={i18n}>
      <div className={`${dark ? 'dark' : ''} min-h-screen bg-bg-secondary text-text-primary`}>
        <header className="flex flex-wrap items-center gap-3 border-b border-border bg-bg-primary px-6 py-4">
          <strong>桌面 UI Review</strong>
          {(
            [
              ['account', '账户登录 / 注册'],
              ['onboarding', '首次引导账户'],
              ['settings', '设置全部 Tab'],
              ['models', '模型页面'],
              ['dictionary', '词典页面'],
              ['history', '历史页面'],
              ['ask', 'Ask 示例卡片'],
              ['corrections', '纠错示例'],
            ] as const
          ).map(([value, label]) => (
            <button key={value} className="btn-secondary px-3 py-2" onClick={() => setPage(value)}>
              {label}
            </button>
          ))}
          <select
            aria-label="预览语言"
            value={language}
            onChange={(event) => {
              setLanguage(event.target.value)
              void i18n.changeLanguage(event.target.value)
            }}
          >
            {UI_LANGUAGES.map(({ value, label }) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <button className="btn-secondary px-3 py-2" onClick={() => setDark(!dark)}>
            {dark ? '浅色' : '深色'}
          </button>
        </header>
        <p role="status" className="px-6 py-3 text-[13px] text-text-secondary">
          {notice}
        </p>
        <div
          data-product-review-surface
          className="mx-auto h-[750px] max-w-[1080px] overflow-auto rounded-[20px] border border-border bg-bg-elevated"
          onSubmitCapture={(event) => {
            event.preventDefault()
            event.stopPropagation()
            setNotice('预览已拦截提交，不发送登录或注册请求。')
          }}
          onClickCapture={(event) => {
            const target = (event.target as HTMLElement).closest('button,a')
            if (!target) return
            const text = target.textContent?.trim() ?? ''
            const label = target.getAttribute('aria-label') ?? ''
            const allowed =
              target.closest('nav') ||
              target.getAttribute('role') === 'switch' ||
              (/^(注册|返回登录|登录|Sign Up|Back to Sign In|Forgot password\?|忘记密码[？?]?)$/i.test(
                text,
              ) &&
                target.getAttribute('type') !== 'submit' &&
                !target.className.includes('bg-accent')) ||
              /显示密码|隐藏密码|show password|hide password/i.test(label)
            if (!allowed) {
              event.preventDefault()
              event.stopPropagation()
              setNotice('此动作已在预览中拦截，不连接服务、不写入配置。')
            }
          }}
        >
          {page === 'account' && <AccountPage />}
          {page === 'onboarding' && (
            <OnboardingLayout
              step={1}
              totalSteps={8}
              title={i18n.t('onboarding.steps.signIn')}
              subtitle={i18n.t('onboarding.steps.signInSub')}
              layout="accountCard"
              showHeading={false}
              nextLabel={i18n.t('onboarding.layout.next')}
              canNext={false}
              canBack
              onNext={() => {}}
              onBack={() => setPage('account')}
              onClose={() => setPage('account')}
            >
              <AccountStep />
            </OnboardingLayout>
          )}
          {page === 'settings' && <Settings />}
          {page === 'models' && (
            <MainLayout onPreviewAction={() => {}} previewPage="models">
              <ModelsPage />
            </MainLayout>
          )}
          {page === 'dictionary' && (
            <MainLayout onPreviewAction={() => {}} previewPage="dictionary">
              <DictionaryPage />
            </MainLayout>
          )}
          {page === 'history' && (
            <MainLayout onPreviewAction={() => {}} previewPage="history">
              <History />
            </MainLayout>
          )}
          {page === 'corrections' && (
            <MainLayout onPreviewAction={() => {}} previewPage="dictionary">
              <div className="p-6">
                <h1 className="mb-6 text-[40px] font-bold">
                  {language === 'zh' ? '词典 · 纠错示例' : 'Dictionary · sample replacements'}
                </h1>
                <CorrectionsTab
                  rules={[
                    {
                      id: 1,
                      pattern: 'Open Type Less',
                      replacement: 'OpenTypeless',
                      enabled: true,
                    },
                    { id: 2, pattern: 'Git Hub', replacement: 'GitHub', enabled: true },
                  ]}
                  query=""
                  onChanged={async () => {}}
                />
                <p className="mt-4 text-[12px] text-text-tertiary">
                  {language === 'zh'
                    ? '示例数据，不保存到应用词典。'
                    : 'Sample data, not saved to the app dictionary.'}
                </p>
              </div>
            </MainLayout>
          )}
          {page === 'ask' && (
            <div className="flex h-full items-center justify-center p-6">
              <AskAnswerCard
                prompt={
                  language === 'zh'
                    ? '怎样把一段想法整理成清楚的工作消息？'
                    : 'How can I turn an idea into a clear work message?'
                }
                answer={
                  language === 'zh'
                    ? '先说结论，再补必要背景，最后明确下一步。\n\n这是一段展示卡片排版的示例，不是实时模型回答。'
                    : 'Start with the point, add essential context, then make the next step explicit.\n\nThis sample demonstrates the card layout, not a live model response.'
                }
                context={language === 'zh' ? '演示内容' : 'Sample content'}
                canCopyAnswer={false}
                onClose={() => setNotice('预览不会关闭桌面窗口。')}
              />
            </div>
          )}
        </div>
      </div>
    </I18nextProvider>
  )
}

await mountBrowserOnlyPreview(window, async () => {
  const initial = useAppStore.getInitialState()
  useAppStore.setState({
    ...initial,
    config: {
      ...initial.config,
      stt_provider: 'cloud',
      llm_provider: 'cloud',
      llm_model: 'default',
      llm_api_key: '',
      stt_api_key: '',
      stt_custom_api_key: '',
    },
    savedConfig: null,
  })
  await i18n.changeLanguage('zh')
  createRoot(document.getElementById('root')!).render(<DesktopUiReview />)
})
