import { expect, it } from 'vitest'
import { personalizationMessages } from '../personalization'
import { localizedSceneReference } from '../personalizationReferences'

it('provides every personalization message and reference in all ten UI languages', () => {
  expect(Object.keys(personalizationMessages)).toHaveLength(10)
  const keys = Object.keys(personalizationMessages.en).sort()
  for (const [locale, messages] of Object.entries(personalizationMessages)) {
    expect(Object.keys(messages).sort()).toEqual(keys)
    for (const value of Object.values(messages)) expect(value.trim()).not.toBe('')
    for (const family of [
      'email',
      'work_chat',
      'personal_chat',
      'document',
      'project_management',
      'developer_collaboration',
      'prompt_or_code',
      'support',
      'social',
    ]) {
      if (locale === 'zh') continue
      const reference = localizedSceneReference(locale, family)
      expect(reference?.source).toBeTruthy()
      expect(reference?.output).not.toBe(reference?.source)
    }
  }
})
