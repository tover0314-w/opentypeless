import type { AppConfig } from '../stores/appStore'

export const OPENAI_MODEL_RETIREMENT_DATE = '2027-01-14'
export const OPENAI_RECOMMENDED_MODEL = 'gpt-6-luna'

type ModelConfig = Pick<AppConfig, 'llm_provider' | 'llm_base_url' | 'llm_model'>

/** Only the official root and the explicitly retired models qualify, never a proxy. */
export function needsOpenaiModelMigration(config: ModelConfig): boolean {
  if (config.llm_provider.trim().toLowerCase() !== 'openai') return false
  if (!['gpt-4o-mini', 'gpt-4o-mini-2024-07-18'].includes(config.llm_model.trim().toLowerCase())) {
    return false
  }
  try {
    const address = config.llm_base_url.trim()
    const url = new URL(address)
    return (
      url.protocol === 'https:' &&
      /^https:\/\/api\.openai\.com\//i.test(address) &&
      !/[?#]/.test(address) &&
      url.hostname === 'api.openai.com' &&
      !url.port &&
      !url.username &&
      !url.password &&
      !url.search &&
      !url.hash &&
      url.pathname.replace(/\/+$/, '') === '/v1'
    )
  } catch {
    return false
  }
}

export function openaiModelRetired(now = new Date()): boolean {
  return now.getTime() >= Date.parse(`${OPENAI_MODEL_RETIREMENT_DATE}T00:00:00Z`)
}
