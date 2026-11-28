import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { test } from 'node:test'

const locales = ['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'it', 'ar', 'hi', 'tr', 'vi', 'th', 'id', 'pl', 'nl']
const interfaceLocales = new Set(['en', 'zh', 'ja', 'ko', 'fr', 'de', 'es', 'pt', 'ru', 'it'])
for (const locale of locales) {
  test(`${locale}: complete installation, model and desktop guidance`, () => {
    const source = readFileSync(locale === 'en' ? 'README.md' : `README_${locale}.md`, 'utf8')
    for (const term of ['sudo apt install', 'chmod +x', 'WEBKIT_DISABLE_DMABUF_RENDERER=1',
      'VITE_API_BASE_URL', 'API_BASE_URL', 'Pro', 'Lifetime Starter',
      'OpenRouter', 'Speaches', 'Ollama']) {
      assert.ok(source.includes(term), `${locale}: missing ${term}`)
    }
    assert.ok(source.includes('width="32" height="32"') ||
      source.includes('provider-integrations.png'), `${locale}: inconsistent provider gallery`)
  })
  test(`${locale}: current documentation, media and configuration contracts`, () => {
    const file = locale === 'en' ? 'README.md' : `README_${locale}.md`
    const source = readFileSync(file, 'utf8')
    assert.ok(source.includes('1.1.90'))
    assert.ok(source.includes('clipboardCopyOnly') || source.includes('Copy-only') || source.includes('仅复制'))
    for (const term of ['/audio/transcriptions', '/chat/completions', 'api.anthropic.com', 'http://localhost:8000/v1', 'http://localhost:11434/v1', 'THIRD_PARTY_NOTICES.md', 'SECURITY.md']) {
      assert.ok(source.includes(term), `${file} missing ${term}`)
    }
    assert.doesNotMatch(source, /xattr\s+-|10h\/mois|10時間\/月|~5M tokens\/mois/)
    for (const match of source.matchAll(/src="([^"]+)"/g)) {
      if (!match[1].startsWith('http')) assert.ok(existsSync(match[1]), match[1])
    }
    assert.equal((source.match(/<details>/g) ?? []).length, (source.match(/<\/details>/g) ?? []).length)
    assert.equal((source.match(/src="docs\/images\/voice-flow-demo.gif"/g) ?? []).length, 1)
  })
  test(`${locale}: language navigation and screenshot geometry`, () => {
    const file = locale === 'en' ? 'README.md' : `README_${locale}.md`
    const source = readFileSync(file, 'utf8')
    const navigation = source.split('</p>')[0]
    for (const target of locales.filter((target) => target !== locale)) {
      const destination = target === 'en' ? 'README.md' : `README_${target}.md`
      assert.ok(navigation.includes(`href="${destination}"`), `${file}: missing ${destination}`)
    }
    const imageLocale = interfaceLocales.has(locale) ? locale : 'en'
    for (const match of source.matchAll(/src="(docs\/images\/v1\.1\.90-[^"]+)"/g)) {
      const path = match[1]
      assert.ok(path.endsWith(`-${imageLocale}.png`) || path.endsWith(`-${imageLocale}.gif`),
        `${file}: wrong screenshot language ${path}`)
      if (!path.includes('-window-') || !path.endsWith('.png')) continue
      const bytes = readFileSync(path)
      const width = bytes.readUInt32BE(16)
      const height = bytes.readUInt32BE(20)
      if (path.includes('-ask-window-')) {
        assert.equal(width, 744)
        assert.ok(height > 0 && height <= 700)
      } else if (path.includes('-settings-window-')) {
        assert.equal(width, 940)
        assert.equal(height, 652)
      } else {
        assert.equal(width, 1080)
        assert.equal(height, 750)
      }
    }
    for (const match of source.matchAll(/href="([^"#]+)"/g)) {
      if (/^(https?:|mailto:)/.test(match[1])) continue
      assert.ok(existsSync(match[1]), `${file}: missing local link ${match[1]}`)
    }
  })
}
