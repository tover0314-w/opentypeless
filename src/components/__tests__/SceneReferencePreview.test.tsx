import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import i18n from '../../i18n'
import { SceneReferencePreview } from '../SceneReferencePreview'

afterEach(cleanup)
beforeEach(async () => {
  await i18n.changeLanguage('zh')
})

it.each([
  'email',
  'work_chat',
  'personal_chat',
  'document',
  'project_management',
  'developer_collaboration',
  'prompt_or_code',
  'support',
  'social',
])('shows distinct reference text with an explicit non-generated label for %s', (family) => {
  render(<SceneReferencePreview family={family} />)
  const source = screen.getByText('你说的话').nextElementSibling?.textContent
  const output = screen.getByText('整理后').nextElementSibling?.textContent
  expect(source).toBeTruthy()
  expect(output).toBeTruthy()
  expect(output).not.toBe(source)
  expect(screen.getByText('参考示例 · 非模型生成，不随 Prompt 修改')).toBeInTheDocument()
})
