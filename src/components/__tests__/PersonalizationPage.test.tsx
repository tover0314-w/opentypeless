import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, expect, it } from 'vitest'
import i18n from '../../i18n'
import { PersonalizationPage } from '../PersonalizationPage'

afterEach(cleanup)
beforeEach(async () => {
  await i18n.changeLanguage('zh')
})

it('uses the shared muted settings surface and one divided scene list', () => {
  render(<PersonalizationPage browserPreview />)
  expect(screen.getByRole('region', { name: '表达习惯' })).toHaveClass('surface-muted')
  const sceneList = screen.getByRole('list', { name: '应用场景' })
  expect(sceneList).toHaveClass('divide-y', 'divide-border-thin')
  expect(sceneList.querySelectorAll(':scope > li')).toHaveLength(9)
  expect(screen.getByRole('button', { name: '工作沟通' })).toHaveClass('cursor-pointer')
  expect(screen.getByRole('button', { name: '工作沟通' })).toHaveClass('hover:bg-fill-hover')
})

it('keeps only the page heading without extra group subtitles or introductory copy', () => {
  render(<PersonalizationPage browserPreview />)
  expect(screen.getAllByRole('heading').map((heading) => heading.textContent)).toEqual(['个性化'])
  expect(
    screen.queryByText('设置默认表达习惯，并按使用场景调整。只整理表达，不补充你没说过的内容。'),
  ).not.toBeInTheDocument()
  expect(screen.getByRole('switch', { name: '按场景整理表达' })).toBeInTheDocument()
})

it('makes personalization an explicit interactive preview without claiming learning is active', () => {
  render(<PersonalizationPage browserPreview />)
  expect(screen.getByRole('heading', { name: '个性化' })).toBeInTheDocument()
  expect(screen.getByText('交互预览 · 不保存设置，不调用模型')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '保留原话' }))
  expect(screen.getByRole('button', { name: '保留原话' })).toHaveAttribute('aria-pressed', 'true')
  expect(screen.queryByText('你说的话')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: '工作沟通' }))
  expect(screen.getByRole('button', { name: '工作沟通' })).toHaveAttribute('aria-expanded', 'true')
  expect(screen.queryByRole('textbox', { name: '工作沟通表达要求' })).not.toBeInTheDocument()
  expect(screen.getByText('整理后')).toBeInTheDocument()
  expect(screen.getByText('参考示例 · 非模型生成，不随 Prompt 修改')).toBeInTheDocument()
})

it('keeps every scene editor secondary to a clearly labeled reference preview', () => {
  render(<PersonalizationPage browserPreview />)
  for (const title of [
    '邮件',
    '工作沟通',
    '日常聊天',
    '文档与笔记',
    '任务与需求',
    '代码协作',
    '开发需求',
    '客户回复',
    '社交发布',
  ]) {
    fireEvent.click(screen.getByRole('button', { name: `编辑${title}` }))
    expect(screen.getByRole('textbox', { name: `${title}表达要求` })).toBeInTheDocument()
    expect(screen.getByText('你说的话')).toBeInTheDocument()
    expect(screen.getByText('整理后')).toBeInTheDocument()
  }
  fireEvent.click(screen.getByRole('button', { name: '测试效果' }))
  expect(screen.getByText('尚未测试')).toBeInTheDocument()
})

it('shows existing application logos and opens only one scene detail at a time', () => {
  render(<PersonalizationPage browserPreview />)
  for (const app of ['Gmail', 'Apple Mail', 'Slack', 'Lark', 'Cursor', 'VS Code']) {
    expect(screen.getByRole('img', { name: app })).toBeInTheDocument()
  }
  fireEvent.click(screen.getByRole('button', { name: '开发需求' }))
  expect(screen.getByRole('button', { name: '开发需求' })).toHaveAttribute('aria-expanded', 'true')
  fireEvent.click(screen.getByRole('button', { name: '工作沟通' }))
  expect(screen.getByRole('button', { name: '开发需求' })).toHaveAttribute('aria-expanded', 'false')
  fireEvent.click(screen.getByRole('button', { name: '工作沟通' }))
  expect(screen.queryByText('示例结果，不是实时模型生成')).not.toBeInTheDocument()
})

it('disables scene switches when automatic adaptation is off and resets preview preferences', () => {
  render(<PersonalizationPage browserPreview />)
  fireEvent.click(screen.getByRole('switch', { name: '按场景整理表达' }))
  expect(screen.getByRole('switch', { name: '启用工作沟通场景' })).toBeDisabled()
  fireEvent.click(screen.getByRole('button', { name: '保留原话' }))
  fireEvent.click(screen.getByRole('button', { name: '恢复默认' }))
  expect(screen.getByRole('switch', { name: '按场景整理表达' })).toHaveAttribute(
    'aria-checked',
    'true',
  )
  expect(screen.getByRole('button', { name: '保留原话' })).toHaveAttribute('aria-pressed', 'true')
})
