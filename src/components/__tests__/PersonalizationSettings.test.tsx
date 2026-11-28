import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '../../i18n'
import { PersonalizationSettings } from '../PersonalizationSettings'
import { useAppStore } from '../../stores/appStore'

vi.mock('../Settings/shared/useAutoSaveConfig', () => ({ useAutoSaveConfig: vi.fn() }))
afterEach(cleanup)
beforeEach(async () => {
  await i18n.changeLanguage('en')
  const defaults = structuredClone(useAppStore.getInitialState().config)
  useAppStore.setState({ config: defaults, savedConfig: defaults, configCommit: null })
})

it('updates the production configuration for preference choices and optional rules', () => {
  render(<PersonalizationSettings browserPreview={false} />)
  fireEvent.click(screen.getByRole('switch', { name: 'Use my preferences' }))
  fireEvent.click(screen.getByRole('button', { name: 'Professional and restrained' }))
  fireEvent.click(screen.getByRole('button', { name: 'Prefer paragraphs' }))
  fireEvent.click(screen.getByRole('button', { name: 'Additional rules (optional)' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Additional rules (optional)' }), {
    target: { value: 'Keep project names.' },
  })
  expect(useAppStore.getState().config.personalization).toMatchObject({
    enabled: true,
    tone: 'professional',
    structure: 'paragraphs',
    rules: 'Keep project names.',
  })
})

it('keeps browser preview preferences separate from actual configuration', () => {
  render(<PersonalizationSettings browserPreview />)
  fireEvent.click(screen.getByRole('button', { name: 'Professional and restrained' }))
  expect(useAppStore.getState().config.personalization.tone).toBe('natural')
})
