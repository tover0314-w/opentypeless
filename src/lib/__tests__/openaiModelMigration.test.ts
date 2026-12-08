import { describe, expect, it } from 'vitest'
import { needsOpenaiModelMigration, openaiModelRetired } from '../openaiModelMigration'
import { LLM_DEFAULT_CONFIG } from '../constants'
import { useAppStore } from '../../stores/appStore'

const old = {
  llm_provider: 'openai' as const,
  llm_base_url: 'https://api.openai.com/v1',
  llm_model: 'gpt-4o-mini',
}

describe('direct OpenAI model migration', () => {
  it.each(['gpt-4o-mini', 'gpt-4o-mini-2024-07-18', ' GPT-4O-MINI '])(
    'offers migration for %s',
    (llm_model) => {
      expect(needsOpenaiModelMigration({ ...old, llm_model })).toBe(true)
      expect(
        needsOpenaiModelMigration({
          ...old,
          llm_model,
          llm_base_url: ' https://api.openai.com/v1/// ',
        }),
      ).toBe(true)
    },
  )
  it.each([
    'https://proxy.test/v1',
    'https://api.openai.com.evil.test/v1',
    'http://api.openai.com/v1',
    'https://api.openai.com/v1/custom',
    'https://api.openai.com/v1?key=test',
    'https://api.openai.com/v1#x',
    'https://user:password@api.openai.com/v1',
    'https://api.openai.com:8443/v1',
    'https://api.openai.com:443/v1',
    'https://api.openai.com/v1?',
    'https://api.openai.com/v1#',
    'not a url',
  ])('never migrates custom address %s', (llm_base_url) => {
    expect(needsOpenaiModelMigration({ ...old, llm_base_url })).toBe(false)
  })
  it.each(['openrouter', 'deepseek', 'cloud'] as const)(
    'leaves provider %s alone',
    (llm_provider) => {
      expect(needsOpenaiModelMigration({ ...old, llm_provider })).toBe(false)
    },
  )
  it.each(['gpt-6-luna', 'gpt-4o', 'openai/gpt-4o-mini', 'gpt-4o-mini-custom'])(
    'leaves model %s alone',
    (llm_model) => {
      expect(needsOpenaiModelMigration({ ...old, llm_model })).toBe(false)
    },
  )
  it('uses retirement wording only after the announced cutoff', () => {
    expect(openaiModelRetired(new Date('2026-12-07T12:00:00Z'))).toBe(false)
    expect(openaiModelRetired(new Date('2027-01-13T23:59:59Z'))).toBe(false)
    expect(openaiModelRetired(new Date('2027-01-14T00:00:00Z'))).toBe(true)
  })
  it('updates only the direct OpenAI preset, not new-user defaults or OpenRouter', () => {
    expect(LLM_DEFAULT_CONFIG.openai.model).toBe('gpt-6-luna')
    expect(LLM_DEFAULT_CONFIG.openrouter.model).toBe('openai/gpt-4o-mini')
    expect(useAppStore.getInitialState().config.llm_provider).toBe('openrouter')
    expect(useAppStore.getInitialState().config.llm_model).toBe('google/gemini-2.5-flash')
  })
})
