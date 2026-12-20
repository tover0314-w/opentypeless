import { openUrl } from '@tauri-apps/plugin-opener'
import { useAuthStore } from '../stores/authStore'
import { createCheckout, getCheckoutOrderStatus } from './api'
import { captureCloudSessionOwner } from './cloud-session'
import { recordExperience } from './experience'
import type { CheckoutProduct } from './constants'
import {
  clearDesktopCheckoutOrder,
  isCheckoutIntentId,
  readDesktopCheckoutOrder,
  rememberDesktopCheckoutOrder,
} from './desktop-checkout-intent'

let inFlight: {
  intentId: string
  isCurrent: () => boolean
  completion: Promise<void>
} | null = null

export async function openDesktopCheckout(
  userId: string,
  product: CheckoutProduct,
  journeyId?: string,
) {
  const owner = useAuthStore.getState().user
  if (owner?.id !== userId) return
  const isSessionCurrent = captureCloudSessionOwner()
  let intentId: string | undefined
  try {
    const checkout = await createCheckout('desktop', product)
    if (!isSessionCurrent() || useAuthStore.getState().user !== owner) return
    if (checkout.checkoutIntentId !== undefined) {
      if (!isCheckoutIntentId(checkout.checkoutIntentId)) throw new Error('Invalid checkout order')
      intentId = checkout.checkoutIntentId
      rememberDesktopCheckoutOrder(localStorage, userId, intentId)
      recordExperience({
        eventName: 'checkout_intent_created',
        product,
        intentId,
        upgradeJourneyId: journeyId,
      })
    }
    useAuthStore.setState({ checkoutPending: true })
    await openUrl(checkout.url)
    if (isSessionCurrent())
      recordExperience({
        eventName: 'checkout_link_open_result',
        product,
        intentId,
        upgradeJourneyId: journeyId,
        result: 'opened',
      })
  } catch (error) {
    if (isSessionCurrent())
      recordExperience({
        eventName: 'checkout_link_open_result',
        product,
        intentId,
        upgradeJourneyId: journeyId,
        result: 'failed',
      })
    throw error
  }
}

/** Return null when this account has no locally tracked order. */
export function refreshDesktopCheckout(userId: string): Promise<void> | null {
  const intentId = readDesktopCheckoutOrder(localStorage, userId)
  const owner = useAuthStore.getState().user
  if (!intentId || owner?.id !== userId) return null
  if (inFlight?.intentId === intentId && inFlight.isCurrent()) return inFlight.completion

  const isSessionCurrent = captureCloudSessionOwner()
  const isCurrent = () =>
    isSessionCurrent() &&
    useAuthStore.getState().user === owner &&
    readDesktopCheckoutOrder(localStorage, userId) === intentId

  if (!isCurrent()) return null
  useAuthStore.setState({ checkoutPending: true })
  const completion = (async () => {
    const order = await getCheckoutOrderStatus(intentId)
    if (!isCurrent() || order.status === 'pending') return
    if (order.status === 'paid') {
      await useAuthStore.getState().refreshSubscription()
      if (!isCurrent()) return
      const account = useAuthStore.getState()
      const entitlementVisible =
        order.product === 'lifetime_starter'
          ? account.plan === 'lifetime_starter'
          : account.plan === 'pro' && account.billingProvider === order.provider
      if (account.subscriptionRefreshState !== 'fresh' || !entitlementVisible) return
      recordExperience({ eventName: 'paid_entitlement_visible', intentId, product: order.product })
    }
    clearDesktopCheckoutOrder(localStorage, userId, intentId)
    useAuthStore.setState({ checkoutPending: false })
  })()
    .catch(() => {
      // Keep the original order available for the next authenticated check.
    })
    .finally(() => {
      if (inFlight?.completion === completion) inFlight = null
    })
  inFlight = { intentId, isCurrent, completion }
  return completion
}
