import { useTranslation } from 'react-i18next'

export function QuotaBar({
  label,
  used,
  limit,
  unit = '',
  divisor = 1,
  format,
  remaining = false,
}: {
  label: string
  used: number
  limit: number
  unit?: string
  divisor?: number
  format?: (amount: number) => string
  remaining?: boolean
}) {
  const { t, i18n } = useTranslation()
  const displayedUsed = remaining ? Math.max(0, Math.min(limit, limit - used)) : used
  const pct = limit > 0 ? Math.max(0, Math.min((displayedUsed / limit) * 100, 100)) : 0
  const numberFormat = new Intl.NumberFormat(i18n.language, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
    useGrouping: false,
  })
  const display = format ?? ((amount: number) => numberFormat.format(amount / divisor))
  const usedDisplay = display(displayedUsed)
  const limitDisplay = display(limit)

  return (
    <div className="space-y-1">
      <div className="flex flex-wrap gap-x-2 justify-between text-[12px]">
        <span className="text-text-secondary">{label}</span>
        <span className="text-text-tertiary">
          {usedDisplay} / {limitDisplay} {unit}
        </span>
      </div>
      <div
        className="h-1.5 bg-bg-secondary rounded-full overflow-hidden"
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('account.quotaUsage', {
          label,
          used: usedDisplay,
          limit: limitDisplay,
          unit,
        })}
      >
        <div
          className={`h-full rounded-full transition-all ${(remaining ? pct === 0 : pct > 90) ? 'bg-error' : 'bg-accent'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
