import { describe, expect, it } from 'vitest'
import { onboardingPracticeMessages } from '../onboardingPractice'

describe('localized desktop practice', () => {
  it('provides every practice string for all supported interface languages', () => {
    expect(Object.keys(onboardingPracticeMessages).sort()).toEqual(
      ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'it'].sort(),
    )
    const keys = Object.keys(onboardingPracticeMessages.en)
    for (const messages of Object.values(onboardingPracticeMessages)) {
      expect(Object.keys(messages)).toEqual(keys)
      for (const value of Object.values(messages)) expect(value.trim()).not.toBe('')
    }
  })

  it('keeps Korean practice instructions and the exercise in Korean', () => {
    expect(onboardingPracticeMessages.ko.sentence).toContain('내일 회의')
    expect(onboardingPracticeMessages.ko.instructions).toContain('캡슐')
    expect(onboardingPracticeMessages.ko.sentence).not.toContain('Move tomorrow')
  })

  it('provides distinct dictation, translation and Ask exercises for every language', () => {
    for (const messages of Object.values(onboardingPracticeMessages)) {
      expect(messages.askSentence.trim()).not.toBe('')
      expect(messages.translateSentence.trim()).not.toBe('')
      expect(
        new Set([messages.sentence, messages.askSentence, messages.translateSentence]).size,
      ).toBe(3)
    }
    expect(onboardingPracticeMessages.ko.askSentence).toContain('무엇을 준비')
    expect(onboardingPracticeMessages.ko.translateSentence).toContain('회의록')
  })
})
