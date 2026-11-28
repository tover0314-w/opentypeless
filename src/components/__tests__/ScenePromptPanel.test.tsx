import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import i18n from '../../i18n'
import { ScenePromptPanel } from '../ScenePromptPanel'

afterEach(cleanup)
beforeEach(async () => {
  await i18n.changeLanguage('zh')
})

it('saves and tests only on explicit clicks, with draft prompt and user text', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  const test = vi
    .fn()
    .mockResolvedValue({ text: 'Real result', provider: 'ollama', model: 'local', elapsedMs: 10 })
  render(
    <ScenePromptPanel
      initialPrompt="Keep it concise."
      defaultPrompt="Keep it concise."
      onSave={save}
      onTest={test}
    />,
  )
  fireEvent.change(screen.getByRole('textbox', { name: '工作沟通表达要求' }), {
    target: { value: 'Avoid greetings.' },
  })
  fireEvent.click(screen.getByRole('button', { name: '测试效果' }))
  fireEvent.change(screen.getByRole('textbox', { name: '试写原文' }), {
    target: { value: 'Please check the button.' },
  })
  expect(save).not.toHaveBeenCalled()
  expect(test).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: '保存' }))
  await waitFor(() => expect(save).toHaveBeenCalledWith('Avoid greetings.'))
  fireEvent.click(screen.getByRole('button', { name: '试一下' }))
  await waitFor(() =>
    expect(test).toHaveBeenCalledWith('Please check the button.', 'Avoid greetings.'),
  )
  expect(await screen.findByText('Real result')).toBeInTheDocument()
  fireEvent.change(screen.getByRole('textbox', { name: '工作沟通表达要求' }), {
    target: { value: 'New prompt.' },
  })
  expect(screen.queryByText('Real result')).not.toBeInTheDocument()
})

it('shows provider errors instead of a synthetic result and allows restoring defaults', async () => {
  const save = vi.fn().mockResolvedValue(undefined)
  render(
    <ScenePromptPanel
      initialPrompt="Custom prompt."
      defaultPrompt="Default prompt."
      onSave={save}
      onTest={vi.fn().mockRejectedValue(new Error('Provider unavailable'))}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: '测试效果' }))
  fireEvent.change(screen.getByRole('textbox', { name: '试写原文' }), {
    target: { value: 'Some input.' },
  })
  fireEvent.click(screen.getByRole('button', { name: '试一下' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Provider unavailable')
  fireEvent.click(screen.getByRole('button', { name: '恢复默认' }))
  await waitFor(() => expect(save).toHaveBeenCalledWith(null))
  expect(screen.getByRole('textbox', { name: '工作沟通表达要求' })).toHaveValue('Default prompt.')
})

it('does not enable real generation in the isolated browser preview', () => {
  render(
    <ScenePromptPanel
      initialPrompt="Default prompt."
      defaultPrompt="Default prompt."
      onSave={vi.fn()}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: '测试效果' }))
  fireEvent.change(screen.getByRole('textbox', { name: '试写原文' }), {
    target: { value: 'Some input.' },
  })
  expect(screen.getByRole('button', { name: '试一下' })).toBeDisabled()
  expect(screen.getByText(/浏览器预览不调用模型/)).toBeInTheDocument()
})
