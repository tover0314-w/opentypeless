import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '../../i18n'
import { PersonalizationSettings } from '../PersonalizationSettings'
import { useAppStore } from '../../stores/appStore'

vi.mock('../Settings/shared/useAutoSaveConfig', () => ({ useAutoSaveConfig: vi.fn() }))
afterEach(cleanup)
beforeEach(async () => {
  await i18n.changeLanguage('zh')
  const defaults = structuredClone(useAppStore.getInitialState().config)
  useAppStore.setState({ config: defaults, savedConfig: defaults, configCommit: null })
})

it('saves the global cleanup choice without a second tone or structure form', () => {
  render(<PersonalizationSettings browserPreview={false} />)
  fireEvent.click(screen.getByRole('combobox', { name: '润色' }))
  fireEvent.click(screen.getByRole('option', { name: '轻改' }))
  expect(useAppStore.getState().config.polish_style).toBe('minimal')
  expect(screen.queryByText('表达语气')).toBeNull()
  expect(screen.queryByText('内容结构')).toBeNull()
})

it('retains legacy instructions until the user edits the consolidated field', () => {
  const config = useAppStore.getState().config
  useAppStore.setState({
    config: {
      ...config,
      polish_custom_prompt: 'Keep names.',
      personalization: { ...config.personalization, enabled: true, rules: 'Keep API terms.' },
    },
  })
  render(<PersonalizationSettings browserPreview={false} />)
  fireEvent.click(screen.getByRole('button', { name: /我的要求/ }))
  expect(screen.getByRole('textbox', { name: '我的要求' })).toHaveValue(
    'Keep names.\n\nKeep API terms.',
  )
  fireEvent.change(screen.getByRole('textbox', { name: '我的要求' }), {
    target: { value: 'Keep names and API terms.' },
  })
  expect(useAppStore.getState().config.polish_custom_prompt).toBe('Keep names and API terms.')
  expect(useAppStore.getState().config.personalization.rules).toBe('')
})

it('keeps browser preview changes isolated from actual configuration', () => {
  const original = useAppStore.getState().config
  render(<PersonalizationSettings browserPreview />)
  fireEvent.click(screen.getByRole('combobox', { name: '润色' }))
  fireEvent.click(screen.getByRole('option', { name: '专业表达' }))
  expect(useAppStore.getState().config).toBe(original)
})
