import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '../../i18n'
import { PersonalizationSettings } from '../PersonalizationSettings'
import { useAppStore } from '../../stores/appStore'

vi.mock('../Settings/shared/useAutoSaveConfig', () => ({ useAutoSaveConfig: vi.fn() }))

beforeEach(async () => {
  await i18n.changeLanguage('zh')
  const config = structuredClone(useAppStore.getInitialState().config)
  useAppStore.setState({ config, savedConfig: config })
})
afterEach(cleanup)

it('shows one cleanup selector, one app switch and no visible instruction form', () => {
  render(<PersonalizationSettings browserPreview />)
  expect(screen.getByRole('combobox', { name: '润色' })).toHaveTextContent('轻改')
  fireEvent.click(screen.getByRole('combobox', { name: '润色' }))
  for (const name of ['关闭', '轻改', '整理', '结构化', '专业表达', '自定义']) {
    expect(screen.getByRole('option', { name })).toBeInTheDocument()
  }
  fireEvent.keyDown(screen.getByRole('combobox', { name: '润色' }), { key: 'Escape' })
  expect(screen.getAllByRole('switch')).toHaveLength(1)
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.queryByText('表达语气')).toBeNull()
  expect(screen.queryByText('内容结构')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: /我的要求/ }))
  expect(screen.getAllByRole('textbox')).toHaveLength(1)
})

it('keeps local preview choices out of saved configuration', () => {
  const original = useAppStore.getState().config
  render(<PersonalizationSettings browserPreview />)
  fireEvent.click(screen.getByRole('combobox', { name: '润色' }))
  fireEvent.click(screen.getByRole('option', { name: '关闭' }))
  expect(screen.getByRole('switch')).toBeDisabled()
  expect(useAppStore.getState().config).toBe(original)
  fireEvent.click(screen.getByRole('combobox', { name: '润色' }))
  fireEvent.click(screen.getByRole('option', { name: '整理' }))
  expect(screen.getByRole('switch')).toBeEnabled()
})

it('restores advanced capabilities without opening another global instruction form', () => {
  render(<PersonalizationSettings browserPreview />)
  fireEvent.click(screen.getByRole('button', { name: '高级设置' }))
  expect(screen.queryByTestId('translation-target-en')).toBeNull()
  expect(
    screen.queryByRole('combobox', { name: `${i18n.t('languageVariants.title')} en` }),
  ).toBeNull()
  expect(screen.queryByRole('button', { name: '配置' })).toBeNull()
  expect(screen.queryByRole('button', { name: '选择' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: '保持原文' }))
  expect(
    screen.getByRole('combobox', { name: `${i18n.t('languageVariants.title')} en` }),
  ).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
})

it('selects a translation language directly without a management step or saving preview data', () => {
  const original = useAppStore.getState().config
  render(<PersonalizationSettings browserPreview />)
  fireEvent.click(screen.getByRole('button', { name: '高级设置' }))
  expect(screen.queryByText('管理翻译语言')).toBeNull()
  expect(screen.queryByRole('switch', { name: i18n.t('settings.translationMode') })).toBeNull()
  fireEvent.click(screen.getByRole('combobox', { name: i18n.t('settings.translationTarget') }))
  fireEvent.click(screen.getByRole('option', { name: '日本語' }))
  expect(
    screen.getByRole('combobox', { name: i18n.t('settings.translationTarget') }),
  ).toHaveTextContent('日本語')
  expect(useAppStore.getState().config).toBe(original)
})
