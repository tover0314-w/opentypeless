import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it } from 'vitest'
import { PersonalizationPreview } from '../PersonalizationPreview'

afterEach(() => {
  cleanup()
  window.location.hash = ''
})

it('restores the full branded shell without activating sidebar actions', () => {
  render(<PersonalizationPreview />)
  expect(screen.getByText('OpenTypeless')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '个性化' })).toHaveAttribute('aria-current', 'page')
  expect(screen.getByRole('button', { name: '账户' })).toBeInTheDocument()
  expect(screen.getByRole('button', { name: '帮助' })).toBeInTheDocument()
  const settings = screen.getByRole('button', { name: '设置' })
  fireEvent.click(settings)
  expect(window.location.hash).toBe('')
  expect(screen.getByRole('status')).toHaveTextContent('本预览不跳转或连接服务')
  expect(screen.getByText('—')).toBeInTheDocument()
})

it('switches preview appearance without changing the browser stored settings', () => {
  const language = localStorage.getItem('ui_language')
  const { container } = render(<PersonalizationPreview />)
  fireEvent.click(screen.getByRole('button', { name: '深色外观' }))
  expect(container.querySelector('.dark')).toBeInTheDocument()
  expect(localStorage.getItem('ui_language')).toBe(language)
  fireEvent.click(screen.getByRole('button', { name: '浅色外观' }))
  expect(container.querySelector('.dark')).not.toBeInTheDocument()
})
