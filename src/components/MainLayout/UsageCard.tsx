import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { hasManagedCloudAccess, useAuthStore } from '../../stores/authStore'
import { formatSpeechTime } from '../../lib/cloud-allowance'
import { newUpgradeJourney, useExperienceExposure, type UpgradeJourney } from '../../lib/experience'

interface Props {
  onUpgrade: (journey?: UpgradeJourney) => void
  track?: boolean
}

export function UsageCard({ onUpgrade, track = true }: Props) {
  const { t, i18n } = useTranslation()
  const auth = useAuthStore()
  const hasCloudAccess = useAuthStore(hasManagedCloudAccess)
  const [journey] = useState(() => newUpgradeJourney('sidebar_usage'))
  const upgradeRef = useExperienceExposure<HTMLButtonElement>(
    track && auth.user && !hasCloudAccess
      ? { eventName: 'upgrade_entry_shown', source: 'sidebar_usage', upgradeJourneyId: journey.id }
      : null,
  )
  const { cloudWordsUsed: used, cloudWordsLimit: limit } = auth
  const quotaLabel = t('onboarding.account.freePlanQuota')
  const formatter = new Intl.NumberFormat(i18n.language)
  const remaining = Math.max(0, Math.min(limit, limit - used))

  const quotaFresh =
    Boolean(auth.user) &&
    auth.subscriptionRefreshState === 'fresh' &&
    auth.quotaDataAvailable !== false
  const dualMeter = quotaFresh && auth.quotaModel === 'legacy_dual_meter'
  const showSpeech = dualMeter && auth.sttSecondsLimit > 0
  const showPolish = dualMeter && auth.llmTokensLimit > 0
  const showWords = quotaFresh && auth.quotaModel === 'cloud_words'
  const pct = limit > 0 ? (remaining / limit) * 100 : 0
  const atLimit = limit > 0 && used >= limit

  return (
    <div className="rounded-[16px] bg-bg-elevated p-4 shadow-sm">
      <div className="text-[14px] text-text-secondary">
        {auth.quotaModel === 'legacy_dual_meter'
          ? t(auth.plan === 'free' ? 'onboarding.mode.oneTimeCredit' : 'account.usageThisMonth')
          : t(auth.plan === 'free' ? 'shell.planFree' : 'shell.cloudWordsTitle')}
      </div>
      <div className="mt-2 text-[12px] text-text-tertiary">{quotaLabel}</div>
      {!showSpeech && !showPolish && !showWords && (
        <div className="mt-2 text-[14px] text-text-tertiary">—</div>
      )}
      {(showSpeech || showPolish) && (
        <div className="mt-2 space-y-1 text-[12px] tabular-nums">
          {showSpeech && (
            <RemainingMeter
              label={t('experience.speech')}
              used={auth.sttSecondsUsed}
              limit={auth.sttSecondsLimit}
              value={formatSpeechTime(
                Math.max(0, auth.sttSecondsLimit - auth.sttSecondsUsed),
                i18n.language,
              )}
            />
          )}
          {showPolish && (
            <RemainingMeter
              label={t('experience.polish')}
              used={auth.llmTokensUsed}
              limit={auth.llmTokensLimit}
              value={
                formatter.format(Math.max(0, auth.llmTokensLimit - auth.llmTokensUsed)) + ' tokens'
              }
            />
          )}
        </div>
      )}
      {showWords && (
        <>
          <div
            className={`mt-2 text-[14px] font-semibold tabular-nums ${atLimit ? 'text-error' : 'text-text-primary'}`}
          >
            {t('shell.wordsUsage', {
              used: formatter.format(remaining),
              limit: formatter.format(limit),
            })}
          </div>
          {limit > 0 && (
            <div
              role="progressbar"
              aria-label={quotaLabel}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              aria-valuetext={t('shell.wordsUsage', {
                used: formatter.format(remaining),
                limit: formatter.format(limit),
              })}
              className="mt-1.5 h-1 overflow-hidden rounded-full bg-fill-tough"
            >
              <div
                className={`h-full rounded-full ${atLimit ? 'bg-error' : 'bg-action'}`}
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
          {atLimit && (
            <p className="m-0 mt-2 text-[12px] leading-4 text-error">{t('shell.quotaReached')}</p>
          )}
        </>
      )}
      <button
        ref={upgradeRef}
        type="button"
        onClick={() => onUpgrade(journey)}
        className="upgrade-action btn-accent mt-3 min-h-[40px] w-full cursor-pointer text-[15px] font-semibold"
      >
        {auth.user && hasCloudAccess ? t('shell.viewPlan') : t('nav.upgrade')}
      </button>
    </div>
  )
}

function RemainingMeter({
  label,
  used,
  limit,
  value,
}: {
  label: string
  used: number
  limit: number
  value: string
}) {
  const pct = Math.max(0, Math.min(100, (1 - used / limit) * 100))
  return (
    <div>
      <div className="flex flex-wrap justify-between gap-1">
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="mt-1 h-1 overflow-hidden rounded-full bg-fill-tough"
      >
        <div
          className={`h-full rounded-full ${pct === 0 ? 'bg-error' : 'bg-accent'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
