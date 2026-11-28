import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { validateUpdaterManifest } from '../validate-updater-manifest.mjs'

function manifest(comment = 'timestamp:1\tfile:setup.exe\tversion:1.1.89') {
  const signature = Buffer.from(
    `untrusted comment: synthetic\n${Buffer.alloc(74).toString('base64')}\ntrusted comment: ${comment}\n${Buffer.alloc(64).toString('base64')}`,
  ).toString('base64')
  return {
    version: '1.1.89',
    platforms: {
      'windows-x86_64-nsis': {
        url: 'https://github.com/example/project/releases/download/v1.1.89/setup.exe',
        signature,
      },
    },
  }
}

test('accepts structurally valid version-bound signatures', () => {
  assert.equal(validateUpdaterManifest(manifest(), '1.1.89'), '1.1.89')
})

test('rejects legacy, mismatched and ambiguous signature versions', () => {
  for (const comment of [
    'timestamp:1\tfile:setup.exe',
    'timestamp:1\tversion:1.1.88',
    'version:1.1.89\tversion:1.1.89',
    'timestamp:1\tversion:',
  ]) {
    assert.throws(() => validateUpdaterManifest(manifest(comment), '1.1.89'))
  }
  assert.throws(() => validateUpdaterManifest(manifest(), '1.1.90'))
})

test('rejects malformed signatures and insecure artifact URLs', () => {
  for (const url of ['http://example.test/setup.exe', 'https://user:secret@example.test/setup.exe']) {
    const value = manifest()
    value.platforms['windows-x86_64-nsis'].url = url
    assert.throws(() => validateUpdaterManifest(value, '1.1.89'))
  }
  const value = manifest()
  value.platforms['windows-x86_64-nsis'].signature = 'not-base64'
  assert.throws(() => validateUpdaterManifest(value, '1.1.89'))
  assert.throws(() => validateUpdaterManifest({ version: '1.1.89', platforms: {} }, '1.1.89'))
})

test('Windows publishing validates the manifest before any remote mutation', () => {
  const source = readFileSync(new URL('../../.github/scripts/publish-signpath-windows-release.ps1', import.meta.url), 'utf8')
  const validation = source.indexOf('node scripts/validate-updater-manifest.mjs')
  assert.ok(validation >= 0)
  const creation = source.indexOf('gh release create')
  assert.ok(creation < 0 || validation < creation)
  assert.ok(validation < source.indexOf('gh release upload'))
})
