import { expect, it } from 'vitest'
import { useAppStore } from '../../stores/appStore'
import { isAppConfigSnapshot } from '../appConfigSnapshot'

it('provides backward-compatible personalization defaults in every renderer config', () => {
  const config = structuredClone(useAppStore.getInitialState().config)
  expect(config.personalization).toEqual({
    enabled: false,
    detail: 'clean',
    tone: 'natural',
    structure: 'auto',
    rules: '',
    disabled_families: [],
  })
  expect(isAppConfigSnapshot(config)).toBe(true)
})

it('rejects invalid personalization choices and unknown disabled families', () => {
  const config = structuredClone(useAppStore.getInitialState().config)
  expect(
    isAppConfigSnapshot({
      ...config,
      personalization: { ...config.personalization, tone: 'invent' },
    }),
  ).toBe(false)
  expect(
    isAppConfigSnapshot({
      ...config,
      personalization: { ...config.personalization, disabled_families: ['unknown'] },
    }),
  ).toBe(false)
})
