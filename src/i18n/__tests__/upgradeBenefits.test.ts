import { describe, expect, it } from 'vitest'
import { PRO_PLAN } from '../../lib/constants'
import de from '../locales/de.json'
import en from '../locales/en.json'
import es from '../locales/es.json'
import fr from '../locales/fr.json'
import itLocale from '../locales/it.json'
import ja from '../locales/ja.json'
import ko from '../locales/ko.json'
import pt from '../locales/pt.json'
import ru from '../locales/ru.json'
import zh from '../locales/zh.json'

const locales = { de, en, es, fr, it: itLocale, ja, ko, pt, ru, zh }

describe('localized upgrade benefit messages', () => {
  it('defines all benefit keys for every locale', () => {
    for (const [locale, messages] of Object.entries(locales)) {
      expect(messages.upgrade.benefits.title.trim(), locale).not.toBe('')
      for (const { labelKey } of PRO_PLAN.benefits) {
        const value = labelKey
          .split('.')
          .reduce<unknown>((obj, key) => (obj as Record<string, unknown>)[key], messages)
        expect(value, locale + '.' + labelKey).toEqual(expect.any(String))
        expect((value as string).trim(), locale + '.' + labelKey).not.toBe('')
      }
    }
  })
})
