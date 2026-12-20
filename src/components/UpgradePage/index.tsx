import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { AudioLines, ArrowUpRight, Check, Loader2, X } from 'lucide-react'
import { hasManagedCloudAccess, useAuthStore } from '../../stores/authStore'
import { CHECKOUT_PLANS, PRO_PLAN, type CheckoutProduct } from '../../lib/constants'
import { CloudApiError } from '../../lib/api'
import { openDesktopCheckout } from '../../lib/desktop-checkout-order'
import {
  readUpgradeJourney,
  recordExperience,
  useExperienceExposure,
  type UpgradeJourney,
} from '../../lib/experience'
import { useRoute } from '../../lib/router'
import {
  clearPendingDesktopCheckout,
  readPendingDesktopCheckout,
  savePendingDesktopCheckout,
} from '../../lib/desktop-checkout-intent'

function checkoutErrorMessage(error: unknown, t: ReturnType<typeof useTranslation>['t']) {
  if (error instanceof CloudApiError) {
    if (error.status === 429) return t('upgrade.checkoutRateLimited')
    if (
      error.code === 'checkout_intent_conflict' ||
      error.code === 'checkout_intent_in_progress' ||
      error.code === 'checkout_intent_claimed'
    ) {
      return t('upgrade.checkoutInProgress')
    }
  }
  return t('upgrade.checkoutTemporarilyUnavailable')
}

export function UpgradePage({ onClose }: { onClose?: () => void } = {}) {
  const {
    user,
    plan,
    source,
    displayName,
    subscriptionStatus,
    billingProvider,
    canMigrateToStripe,
    quotaModel,
    displayWordsUsedEstimate,
    displayWordsLimit,
    cloudWordsUsed,
    cloudWordsLimit,
    checkoutPending,
    sttSecondsUsed,
    sttSecondsLimit,
    llmTokensUsed,
    llmTokensLimit,
    quotaDataAvailable,
    subscriptionRefreshState,
  } = useAuthStore()
  const { t } = useTranslation()
  const { navigate, closeModal } = useRoute()
  const [loadingProduct, setLoadingProduct] = useState<CheckoutProduct | null>(null)
  const [error, setError] = useState<string | null>(null)
  const checkoutInFlight = useRef(false)
  const resumeAttempted = useRef(false)
  const [journey] = useState(() => readUpgradeJourney())

  const hasCloudAccess = useAuthStore(hasManagedCloudAccess)
  const hasLifetimeAccess =
    plan === 'lifetime_starter' || source === 'lifetime' || source === 'appsumo'
  const hasMonthlyAccess = !hasLifetimeAccess && plan === 'pro' && hasCloudAccess
  const isCreemMigration =
    billingProvider === 'creem' &&
    canMigrateToStripe &&
    (subscriptionStatus === 'past_due' || subscriptionStatus === 'unpaid')
  const hasLifetimeCheckoutPlan = CHECKOUT_PLANS.some(
    (checkoutPlan) => checkoutPlan.product === 'lifetime_starter',
  )
  const visiblePlans = hasLifetimeAccess
    ? []
    : isCreemMigration
      ? CHECKOUT_PLANS.filter((checkoutPlan) => checkoutPlan.product === 'pro_monthly')
      : hasMonthlyAccess
        ? CHECKOUT_PLANS.filter((checkoutPlan) => checkoutPlan.product === 'lifetime_starter')
        : [...CHECKOUT_PLANS].sort(
            (left, right) =>
              Number(right.product === 'pro_monthly') - Number(left.product === 'pro_monthly'),
          )
  const wordsUsed =
    quotaModel === 'legacy_dual_meter' && displayWordsLimit > 0
      ? displayWordsUsedEstimate
      : cloudWordsUsed
  const wordsLimit =
    quotaModel === 'legacy_dual_meter' && displayWordsLimit > 0
      ? displayWordsLimit
      : cloudWordsLimit
  const upgradeRef = useExperienceExposure<HTMLDivElement>(
    user
      ? {
          eventName: 'upgrade_page_viewed',
          source: journey.source,
          upgradeJourneyId: journey.id,
          product: visiblePlans[0]?.product,
        }
      : null,
  )
  const showActualQuota =
    user && quotaDataAvailable !== false && subscriptionRefreshState === 'fresh'
  const canStartCheckout = (product: CheckoutProduct) => {
    if (hasLifetimeAccess) return false
    if (isCreemMigration) return product === 'pro_monthly'
    if (product === 'lifetime_starter') return true
    return !hasCloudAccess
  }

  const handleSubscribe = useCallback(
    async (product: CheckoutProduct, purchaseJourney: UpgradeJourney = journey) => {
      if (checkoutInFlight.current) return
      recordExperience({
        eventName: 'checkout_clicked',
        product,
        upgradeJourneyId: purchaseJourney.id,
      })
      if (!user) {
        try {
          savePendingDesktopCheckout(localStorage, product, Date.now(), purchaseJourney)
          navigate('account')
        } catch {
          setError(t('upgrade.checkoutTemporarilyUnavailable'))
        }
        return
      }

      checkoutInFlight.current = true
      setLoadingProduct(product)
      setError(null)
      try {
        await openDesktopCheckout(user.id, product, purchaseJourney.id)
        clearPendingDesktopCheckout(localStorage)
      } catch (e) {
        setError(checkoutErrorMessage(e, t))
      } finally {
        checkoutInFlight.current = false
        setLoadingProduct(null)
      }
    },
    [navigate, t, user, journey],
  )

  useEffect(() => {
    if (!user || resumeAttempted.current) return
    const pending = readPendingDesktopCheckout(localStorage)
    if (!pending) return
    resumeAttempted.current = true
    clearPendingDesktopCheckout(localStorage)
    void handleSubscribe(pending.product, pending.journey ?? journey)
  }, [handleSubscribe, user, journey])

  return (
    <div ref={upgradeRef} className="upgrade-page">
      <header className="upgrade-header">
        <span className="upgrade-mark" aria-hidden="true">
          <AudioLines size={25} strokeWidth={1.8} />
        </span>
        <div className="upgrade-heading">
          <h1>{hasCloudAccess ? t('upgrade.title') : t('experience.upgradePro')}</h1>
          <p>{t('upgrade.serviceSubtitle')}</p>
        </div>
        <div className="upgrade-header-actions">
          <span className="upgrade-current-plan">
            {t('upgrade.currentPlan', {
              plan: isCreemMigration ? t('upgrade.paymentNeedsAttention') : displayName,
            })}
          </span>
          <button
            type="button"
            aria-label={t('common.close')}
            onClick={onClose ?? closeModal}
            className="upgrade-close"
          >
            <X size={18} strokeWidth={1.8} />
          </button>
        </div>
      </header>

      {user && checkoutPending && (
        <p role="status" className="upgrade-status">
          {t('upgrade.checkoutAwaitingConfirmation')}
        </p>
      )}

      {visiblePlans.length > 0 && (
        <div className="upgrade-offers">
          {visiblePlans.map((checkoutPlan) => {
            const isLoading = loadingProduct === checkoutPlan.product
            const isLifetime = checkoutPlan.product === 'lifetime_starter'
            const isMigrationPlan = isCreemMigration && !isLifetime
            const recommended = hasMonthlyAccess ? isLifetime : !isLifetime
            const price =
              hasMonthlyAccess && isLifetime && checkoutPlan.upgradePrice
                ? checkoutPlan.upgradePrice
                : checkoutPlan.price
            const sublineKey =
              hasMonthlyAccess && isLifetime && checkoutPlan.upgradeSublineKey
                ? checkoutPlan.upgradeSublineKey
                : checkoutPlan.sublineKey
            const priceLabel = (
              <p className="upgrade-price">
                <span>{price}</span>
                <small>/ {t(checkoutPlan.periodKey)}</small>
              </p>
            )

            return (
              <section
                key={checkoutPlan.product}
                className={`upgrade-offer ${recommended ? 'upgrade-offer-primary' : 'upgrade-offer-secondary'}`}
              >
                <div className="upgrade-offer-copy">
                  <div className="upgrade-offer-heading">
                    <h2>{isMigrationPlan ? t('upgrade.restorePro') : t(checkoutPlan.nameKey)}</h2>
                    {recommended && (
                      <span className="upgrade-recommendation">
                        {t(hasMonthlyAccess ? 'upgrade.lifetimeBadge' : 'experience.recommended')}
                      </span>
                    )}
                  </div>
                  {recommended && priceLabel}
                  <p className="upgrade-allowance">{t('experience.proQuota')}</p>
                  {recommended && (
                    <p className="upgrade-plan-terms">
                      {isMigrationPlan
                        ? t('upgrade.migrationDescription')
                        : t(checkoutPlan.descriptionKey)}
                    </p>
                  )}
                  {hasMonthlyAccess && sublineKey && (
                    <p className="upgrade-plan-terms">{t(sublineKey)}</p>
                  )}
                </div>
                <div className="upgrade-offer-actions">
                  {!recommended && priceLabel}
                  {canStartCheckout(checkoutPlan.product) && (
                    <button
                      onClick={() => handleSubscribe(checkoutPlan.product)}
                      type="button"
                      disabled={loadingProduct !== null}
                      className={`upgrade-purchase ${recommended ? 'upgrade-purchase-primary' : 'upgrade-purchase-secondary'}`}
                    >
                      {isLoading && <Loader2 size={15} className="animate-spin" />}
                      <span>
                        {isLoading
                          ? t('upgrade.openingCheckout')
                          : isMigrationPlan
                            ? t('upgrade.switchToStripe')
                            : t(checkoutPlan.ctaKey)}
                      </span>
                      {!isLoading && <ArrowUpRight size={15} aria-hidden="true" />}
                    </button>
                  )}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <section className="upgrade-benefits">
        <h2>{t('upgrade.benefits.title')}</h2>
        <ul>
          {PRO_PLAN.benefits.map((benefit) => (
            <li key={benefit.labelKey}>
              <Check size={14} strokeWidth={2.2} aria-hidden="true" />
              <span>
                {t(
                  benefit.labelKey === 'upgrade.benefits.cloudWords'
                    ? 'upgrade.serviceBenefit'
                    : benefit.labelKey,
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>

      {showActualQuota && (
        <section className="upgrade-quota">
          <h3>{t('experience.currentQuota')}</h3>
          <div className="upgrade-quota-grid">
            {quotaModel === 'legacy_dual_meter' ? (
              <>
                {sttSecondsLimit > 0 && (
                  <QuotaBar
                    label={t('experience.speech')}
                    used={sttSecondsUsed}
                    limit={sttSecondsLimit}
                    unit={t('experience.minutes')}
                    divisor={60}
                  />
                )}
                {llmTokensLimit > 0 && (
                  <QuotaBar
                    label={t('experience.polish')}
                    used={llmTokensUsed}
                    limit={llmTokensLimit}
                    unit="k tokens"
                    divisor={1000}
                  />
                )}
              </>
            ) : (
              wordsLimit > 0 && (
                <QuotaBar
                  label={t('upgrade.cloudWords')}
                  used={wordsUsed}
                  limit={wordsLimit}
                  unit={t('upgrade.kWords')}
                  divisor={1000}
                />
              )
            )}
          </div>
        </section>
      )}

      {visiblePlans.length > 0 && <p className="upgrade-footnote">{t('experience.quotaNote')}</p>}

      {hasLifetimeAccess ? (
        <p className="upgrade-status upgrade-status-active">
          <Check size={14} />
          {t('upgrade.thankYou')}
        </p>
      ) : hasCloudAccess ? (
        <p className="upgrade-status upgrade-status-active">
          <Check size={14} />
          {hasLifetimeCheckoutPlan
            ? t(
                'upgrade.monthlyActiveLifetimeHint',
                'Pro is active. Lifetime is available as a one-time upgrade.',
              )
            : t('upgrade.monthlyActive', 'Pro is active.')}
        </p>
      ) : (
        !user && <p className="upgrade-status">{t('upgrade.signInFirst')}</p>
      )}
      {error && (
        <p role="alert" className="upgrade-error">
          {error}
        </p>
      )}
    </div>
  )
}

function QuotaBar({
  label,
  used,
  limit,
  unit,
  divisor,
}: {
  label: string
  used: number
  limit: number
  unit: string
  divisor: number
}) {
  const { t } = useTranslation()
  const pct = limit > 0 ? Math.max(0, Math.min((used / limit) * 100, 100)) : 0
  const usedDisplay = (used / divisor).toFixed(1)
  const limitDisplay = (limit / divisor).toFixed(1)

  return (
    <div className="upgrade-quota-meter">
      <div className="upgrade-quota-label">
        <span>{label}</span>
        <span>
          {usedDisplay} / {limitDisplay} {unit}
        </span>
      </div>
      <div
        className="upgrade-quota-track"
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
          className={`upgrade-quota-fill ${pct > 90 ? 'upgrade-quota-fill-low' : ''}`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}
