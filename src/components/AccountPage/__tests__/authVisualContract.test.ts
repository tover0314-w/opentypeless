import { expect, it } from 'vitest'
import accountSource from '../index.tsx?raw'
import onboardingSource from '../../Onboarding/AccountStep.tsx?raw'

it('uses the same restrained branded authentication surface in both desktop entry points', () => {
  expect(accountSource).toContain('data-auth-heading')
  expect(accountSource).toContain('<AppLogo size={48}')
  expect(accountSource).not.toContain('<details className="account-email-login">')
  expect(onboardingSource).not.toContain('<details className="account-email-login">')
  expect(onboardingSource).toContain('account-auth account-auth-onboarding')
  expect(onboardingSource).toContain('<AppLogo size={48}')
  expect(onboardingSource).toContain('data-auth-heading')
  expect(onboardingSource).toContain('data-auth-mode-switch')
  expect(onboardingSource).not.toContain('auth-mode-tabs')
})

it('does not present decorative fake progress or heavy shadows during authentication', () => {
  expect(onboardingSource).not.toContain('shimmer-sweep')
  expect(onboardingSource).not.toContain('soft-pulse')
  expect(onboardingSource).not.toContain('0 10px 40px')
})

it('labels browser registration explicitly in both authentication entry points', () => {
  expect(accountSource).toContain("t('account.signUpInBrowser')")
  expect(onboardingSource).toContain("t('account.signUpInBrowser')")
})

it('does not keep an intermediate registration screen in either entry point', () => {
  expect(accountSource).not.toContain('setTab')
  expect(onboardingSource).not.toContain('setTab')
})
