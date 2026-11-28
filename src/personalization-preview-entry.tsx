import { createRoot } from 'react-dom/client'
import { mountBrowserOnlyPreview } from './lib/onboardingPreviewBoundary'
import './styles/globals.css'

const mounted = await mountBrowserOnlyPreview(window, async () => {
  const { PersonalizationPreview } = await import('./components/PersonalizationPreview')
  const root = document.getElementById('root')
  if (root) createRoot(root).render(<PersonalizationPreview />)
})
if (!mounted) {
  const root = document.getElementById('root')
  if (root) root.textContent = '此预览仅在普通浏览器运行，不连接原生应用。'
}
