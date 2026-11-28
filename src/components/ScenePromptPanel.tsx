import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { SceneTextPreviewResult } from '../lib/tauri'

interface Props {
  sceneTitle?: string
  initialPrompt: string
  defaultPrompt: string
  onSave: (prompt: string | null) => Promise<void>
  onTest?: (text: string, prompt: string) => Promise<SceneTextPreviewResult>
}

export function ScenePromptPanel({
  sceneTitle = '工作沟通',
  initialPrompt,
  defaultPrompt,
  onSave,
  onTest,
}: Props) {
  const { t } = useTranslation()
  const [testOpen, setTestOpen] = useState(false)
  const [prompt, setPrompt] = useState(initialPrompt)
  const [saved, setSaved] = useState(initialPrompt)
  const [text, setText] = useState('')
  const [result, setResult] = useState<SceneTextPreviewResult | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [status, setStatus] = useState('')
  const mounted = useRef(true)
  const pending = useRef(false)
  const generation = useRef(0)
  useEffect(() => {
    mounted.current = true
    return () => {
      mounted.current = false
      generation.current += 1
    }
  }, [])

  const invalidate = () => {
    generation.current += 1
    setResult(null)
    setError('')
    setStatus('')
  }
  const run = async (action: () => Promise<void>) => {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    setStatus('')
    try {
      await action()
    } catch (failure) {
      if (mounted.current) setError(failure instanceof Error ? failure.message : String(failure))
    } finally {
      pending.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return (
    <div className="space-y-3">
      <label className="block text-[14px] text-text-primary">
        {t('personalization.requirements')}
        <textarea
          aria-label={t('personalization.requirementsLabel', { scene: sceneTitle })}
          value={prompt}
          disabled={busy}
          maxLength={4000}
          rows={4}
          onChange={(event) => {
            invalidate()
            setPrompt(event.target.value)
          }}
          className="field-control mt-2 w-full resize-y"
        />
      </label>
      <p className="text-[12px] leading-5 text-text-tertiary">
        {t('personalization.requirementsHint')}
      </p>
      <div className="flex flex-wrap justify-end gap-2">
        <button
          type="button"
          disabled={busy}
          className="btn-outline h-8 cursor-pointer px-3 text-[14px]"
          onClick={() =>
            run(async () => {
              await onSave(null)
              invalidate()
              setPrompt(defaultPrompt)
              setSaved(defaultPrompt)
              setStatus(t('personalization.resetDone'))
            })
          }
        >
          {t('scenes.resetSystemScene')}
        </button>
        <button
          type="button"
          disabled={busy || prompt === saved}
          className="btn-outline h-8 cursor-pointer px-3 text-[14px]"
          onClick={() => {
            invalidate()
            setPrompt(saved)
          }}
        >
          {t('common.cancel')}
        </button>
        <button
          type="button"
          disabled={busy || !prompt.trim() || prompt === saved}
          className="btn-primary h-8 cursor-pointer px-3 text-[14px]"
          onClick={() =>
            run(async () => {
              await onSave(prompt.trim())
              setSaved(prompt.trim())
              setPrompt(prompt.trim())
              setStatus(t('personalization.saved'))
            })
          }
        >
          {t('common.save')}
        </button>
      </div>
      <button
        type="button"
        aria-expanded={testOpen}
        onClick={() => setTestOpen(!testOpen)}
        className="flex min-h-10 w-full cursor-pointer items-center justify-between border-t border-border-thin pt-3 text-left text-[14px] text-text-secondary hover:text-text-primary"
      >
        {t('personalization.test')}
        <span aria-hidden="true">{testOpen ? '−' : '+'}</span>
      </button>
      {testOpen && (
        <div className="space-y-3">
          <label className="block text-[14px]">
            {t('personalization.input')}
            <textarea
              aria-label={t('personalization.input')}
              value={text}
              disabled={busy}
              maxLength={8000}
              rows={3}
              placeholder={t('personalization.inputPlaceholder')}
              onChange={(event) => {
                invalidate()
                setText(event.target.value)
              }}
              className="field-control mt-2 w-full resize-y"
            />
          </label>
          <div className="flex items-center justify-between gap-4">
            <p className="text-[12px] leading-5 text-text-tertiary">
              {onTest ? t('personalization.testNotice') : t('personalization.browserNotice')}
            </p>
            <button
              type="button"
              disabled={busy || !onTest || !text.trim() || !prompt.trim()}
              className="btn-primary h-8 shrink-0 cursor-pointer px-3 text-[14px]"
              onClick={() =>
                run(async () => {
                  if (!onTest) return
                  setResult(null)
                  const current = ++generation.current
                  const output = await onTest(text, prompt)
                  if (generation.current === current) setResult(output)
                })
              }
            >
              {busy ? t('personalization.working') : t('personalization.try')}
            </button>
          </div>
          {!result && !error && (
            <p className="rounded-[8px] border border-dashed border-border px-4 py-3 text-[13px] text-text-tertiary">
              {busy ? t('personalization.generating') : t('personalization.untested')}
            </p>
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-[13px] text-error">
          {error}
        </p>
      )}
      {status && (
        <p role="status" className="text-[12px] text-text-tertiary">
          {status}
        </p>
      )}
      {result && (
        <div className="rounded-[8px] border border-border-thin bg-bg-elevated p-4">
          <p className="mb-2 text-[12px] text-text-tertiary">
            {sceneTitle} · {result.provider} / {result.model} · {result.elapsedMs} ms ·
            {t('personalization.currentRules')}
          </p>
          <p className="whitespace-pre-wrap text-[14px] leading-6">{result.text}</p>
        </div>
      )}
    </div>
  )
}
