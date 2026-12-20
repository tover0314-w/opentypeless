import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useAppStore, type RealtimeSettings } from '../../stores/appStore'
import { useProviderCredential } from '../../hooks/useProviderCredential'
import { realtimeCredentialSlot, testRealtimeConnection } from '../../lib/tauri'
import { isRealtimeErrorKey, type RealtimeErrorKey } from '../../lib/capsuleError'
import { Select } from './Select'

const hasControl = (raw: string) => /\p{Cc}/u.test(raw)

function endpointKind(raw: string) {
  try {
    const url = new URL(raw)
    if (
      !/^wss?:\/\//i.test(raw) ||
      url.username ||
      url.password ||
      raw.includes('#') ||
      hasControl(raw) ||
      [...url.searchParams.keys()].some(
        (key) => !['intent', 'model', 'deployment', 'api-version'].includes(key),
      )
    )
      return 'invalid'
    return url.protocol === 'ws:' &&
      !['localhost', '[::1]'].includes(url.hostname) &&
      !/^127\.\d+\.\d+\.\d+$/.test(url.hostname)
      ? 'insecure'
      : 'valid'
  } catch {
    return 'invalid'
  }
}

export function RealtimeFields() {
  const { t } = useTranslation()
  const settings = useAppStore((s) => s.config.stt_realtime)
  const language = useAppStore((s) => s.config.stt_language)
  const updateConfig = useAppStore((s) => s.updateConfig)
  const [draft, setDraft] = useState<string | null>(null)
  const endpoint = draft ?? settings.endpoint
  const kind = endpointKind(endpoint)
  const vad = settings.turn_detection
  const reset = () => {
    useAppStore.getState().setSttTestStatus('idle')
    useAppStore.getState().setSttLatencyMs(null)
  }
  const update = (patch: Partial<RealtimeSettings>) => {
    reset()
    updateConfig({ stt_realtime: { ...settings, ...patch } })
  }
  const changeEndpoint = (raw: string, allow = false) => {
    const value = hasControl(raw) ? raw : raw.trim()
    const type = endpointKind(value)
    if (value && (type === 'invalid' || (type === 'insecure' && !allow))) {
      setDraft(value)
      update({ endpoint: '', allow_insecure_remote: false })
    } else {
      setDraft(null)
      update({ endpoint: value, allow_insecure_remote: type === 'insecure' && allow })
    }
  }
  return (
    <div className="@container space-y-3 py-3 text-[13px] text-text-secondary">
      <label className="block space-y-1">
        <span>{t('realtime.endpoint')}</span>
        <input
          className="field-control w-full"
          value={endpoint}
          spellCheck={false}
          autoComplete="off"
          placeholder="wss://example.org/v1/realtime?intent=transcription"
          onChange={(e) => changeEndpoint(e.target.value)}
        />
      </label>
      {endpoint && kind === 'invalid' && (
        <p role="alert" className="text-error">
          {t('realtime.invalid')}
        </p>
      )}
      {kind === 'insecure' && (
        <label className="flex items-start gap-2 text-error">
          <input
            type="checkbox"
            checked={settings.allow_insecure_remote}
            onChange={(e) => changeEndpoint(endpoint, e.target.checked)}
          />
          {t('realtime.insecure')}
        </label>
      )}
      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1">
          <span>{t('settings.customSttModel')}</span>
          <input
            className="field-control w-full"
            value={settings.model}
            onChange={(e) => update({ model: e.target.value })}
          />
        </label>
        <div className="space-y-1">
          <span>{t('realtime.rate')}</span>
          <Select
            aria-label={t('realtime.rate')}
            value={String(settings.wire_rate)}
            options={[16000, 24000].map((rate) => ({
              value: String(rate),
              label: rate / 1000 + ' kHz',
            }))}
            onChange={(v) => update({ wire_rate: v === '16000' ? 16000 : 24000 })}
          />
        </div>
      </div>
      <div
        className={
          vad === 'manual'
            ? 'grid grid-cols-2 gap-3'
            : 'grid grid-cols-2 gap-3 @[480px]:grid-cols-4'
        }
      >
        <div className="flex min-w-0 flex-col justify-end gap-1">
          <span>{t('realtime.turn')}</span>
          <Select
            className={
              vad === 'manual'
                ? undefined
                : '@[480px]:@max-[544px]:[&>button]:gap-1 @[480px]:@max-[544px]:[&>button]:px-1.5!'
            }
            aria-label={t('realtime.turn')}
            value={vad === 'manual' ? 'manual' : 'vad'}
            options={[
              { value: 'manual', label: t('realtime.manual') },
              { value: 'vad', label: t('realtime.vad') },
            ]}
            onChange={(v) =>
              update({
                turn_detection:
                  v === 'manual' ? 'manual' : { server_vad_ordered_pong: { silence_ms: 640 } },
              })
            }
          />
        </div>

        {vad !== 'manual' && (
          <label className="flex min-w-0 flex-col justify-end gap-1">
            <span>{t('realtime.silence')}</span>
            <input
              type="number"
              min={1}
              max={65535}
              className="field-control w-full"
              key={vad.server_vad_ordered_pong.silence_ms}
              defaultValue={vad.server_vad_ordered_pong.silence_ms}
              onBlur={(e) => {
                const ms = e.currentTarget.valueAsNumber
                if (Number.isInteger(ms) && ms > 0 && ms <= 65535)
                  update({ turn_detection: { server_vad_ordered_pong: { silence_ms: ms } } })
                else e.currentTarget.value = String(vad.server_vad_ordered_pong.silence_ms)
              }}
            />
          </label>
        )}
        <div
          className={
            vad === 'manual'
              ? 'flex min-w-0 flex-col justify-end gap-1'
              : 'col-span-full flex min-w-0 flex-col justify-end gap-1 @[480px]:col-span-2'
          }
        >
          <span>{t('realtime.auth')}</span>
          <Select
            aria-label={t('realtime.auth')}
            value={settings.authentication}
            options={[
              { value: 'bearer', label: 'Bearer' },
              { value: 'none', label: t('realtime.none') },
            ]}
            onChange={(v) => update({ authentication: v === 'none' ? 'none' : 'bearer' })}
          />
        </div>
      </div>
      <p className="text-[12px] text-text-tertiary">
        {vad === 'manual' ? t('realtime.manualHint') : t('realtime.vadHint')}
      </p>
      {settings.endpoint && (
        <EndpointProbe
          key={JSON.stringify([settings.endpoint, settings.authentication])}
          settings={settings}
          language={language}
        />
      )}
    </div>
  )
}

function EndpointProbe({ settings, language }: { settings: RealtimeSettings; language: string }) {
  const { t } = useTranslation()
  const [slot, setSlot] = useState<string | null>(null)
  const endpoint = settings.endpoint
  const insecure = settings.allow_insecure_remote
  useEffect(() => {
    let active = true
    realtimeCredentialSlot({ endpoint, allow_insecure_remote: insecure })
      .then((value) => {
        if (active) setSlot(value)
      })
      .catch(() => {
        if (active) setSlot('')
      })
    return () => {
      active = false
    }
  }, [endpoint, insecure])
  if (slot === null) return null
  if (!slot)
    return (
      <p role="alert" className="text-error">
        {t('realtime.invalid')}
      </p>
    )
  return <Connection key={slot} settings={settings} language={language} slot={slot} />
}

function Connection({
  settings,
  language,
  slot,
}: {
  settings: RealtimeSettings
  language: string
  slot: string
}) {
  const { t } = useTranslation()
  const bearer = settings.authentication === 'bearer'
  const credential = useProviderCredential('stt', slot, '', bearer)
  const status = useAppStore((s) => s.sttTestStatus)
  const latency = useAppStore((s) => s.sttLatencyMs)
  const setStatus = useAppStore((s) => s.setSttTestStatus)
  const setLatency = useAppStore((s) => s.setSttLatencyMs)
  const [failure, setFailure] = useState<RealtimeErrorKey | 'stt_timeout' | null>(null)
  const revision = useRef(0)
  function invalidateProbe() {
    revision.current++
  }
  const identity = JSON.stringify([settings, language])
  // Invalidate the old probe before the new test button can be clicked.
  useLayoutEffect(() => {
    setStatus('idle')
    setLatency(null)
    return invalidateProbe
  }, [identity, setStatus, setLatency])
  async function test() {
    setFailure(null)
    const request = ++revision.current
    setStatus('testing')
    setLatency(null)
    try {
      if (!(await credential.flush())) {
        if (request === revision.current) setStatus('error')
        return
      }
      if (request !== revision.current) return
      const ms = await testRealtimeConnection(settings, language)
      if (request !== revision.current) return
      setLatency(ms)
      setStatus('success')
    } catch (error) {
      if (request === revision.current) {
        setFailure(isRealtimeErrorKey(error) || error === 'stt_timeout' ? error : null)
        setStatus('error')
      }
    }
  }
  return (
    <div className="space-y-2">
      {bearer && (
        <input
          type="password"
          autoComplete="off"
          aria-label={t('settings.apiKey')}
          placeholder={t('settings.enterApiKey')}
          className="field-control w-full"
          value={credential.value}
          onChange={(e) => {
            invalidateProbe()
            setStatus('idle')
            credential.edit(e.target.value)
          }}
          onBlur={() => void credential.flush()}
        />
      )}
      {credential.error && (
        <p role="alert" className="text-error">
          {t('realtime.vaultError')}
        </p>
      )}
      <div className="flex items-center gap-3">
        <button
          type="button"
          className="btn-outline shrink-0 px-3 py-2 disabled:opacity-40"
          disabled={
            !settings.model.trim() ||
            status === 'testing' ||
            (bearer && (!credential.value.trim() || !!credential.error))
          }
          onClick={test}
        >
          {t('onboarding.stt.testButton')}
        </button>
        <span
          role="status"
          className={status === 'error' ? 'min-w-0 break-words text-error' : undefined}
        >
          {status === 'testing'
            ? '…'
            : status === 'success'
              ? t('onboarding.stt.connectionOk') + ' · ' + latency + ' ms'
              : status === 'error'
                ? failure
                  ? t(`capsule.errors.${failure}`)
                  : t('onboarding.stt.connectionFail')
                : null}
        </span>
      </div>
    </div>
  )
}
