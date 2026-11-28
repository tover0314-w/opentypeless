import { readFileSync, statSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

function decodeBase64(value) {
  if (typeof value !== 'string' || value.length > 8192 || !/^[A-Za-z0-9+/]+={0,2}$/.test(value)) {
    throw new Error('Invalid updater signature encoding')
  }
  const decoded = Buffer.from(value, 'base64')
  if (decoded.toString('base64') !== value) throw new Error('Invalid updater signature encoding')
  return decoded
}

export function validateUpdaterManifest(manifest, expectedVersion) {
  if (typeof expectedVersion !== 'string' ||
      !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(expectedVersion) ||
      manifest?.version !== expectedVersion ||
      !manifest.platforms || typeof manifest.platforms !== 'object' || Array.isArray(manifest.platforms)) {
    throw new Error('Updater manifest version or platforms are invalid')
  }
  const entries = Object.entries(manifest.platforms)
  if (entries.length === 0 || entries.length > 32) throw new Error('Invalid updater platform count')
  for (const [platform, entry] of entries) {
    if (!/^(darwin|windows|linux)-[a-z0-9_-]+$/.test(platform)) {
      throw new Error('Invalid updater platform')
    }
    if (!entry || typeof entry.url !== 'string') throw new Error('Invalid updater artifact entry')
    const url = new URL(entry.url)
    if (url.protocol !== 'https:' || url.username || url.password || url.hash) {
      throw new Error('Updater artifact URL must use HTTPS without credentials')
    }
    const lines = decodeBase64(entry.signature).toString('utf8').trimEnd().split(/\r?\n/)
    if (lines.length !== 4 || !lines[0].startsWith('untrusted comment: ') ||
        !lines[2].startsWith('trusted comment: ') ||
        decodeBase64(lines[1]).length !== 74 || decodeBase64(lines[3]).length !== 64) {
      throw new Error('Updater signature format is invalid')
    }
    const versions = lines[2].slice('trusted comment: '.length).split('\t')
      .filter((field) => field.startsWith('version:'))
      .map((field) => field.slice('version:'.length))
    if (versions.length !== 1 || versions[0] !== expectedVersion) {
      throw new Error('Updater signature must bind the manifest version')
    }
  }
  return expectedVersion
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    if (statSync(process.argv[2]).size > 1024 * 1024) throw new Error('Manifest exceeds size limit')
    const manifest = JSON.parse(readFileSync(process.argv[2], 'utf8').replace(/^\uFEFF/, ''))
    console.log(validateUpdaterManifest(manifest, process.argv[3]))
  } catch {
    console.error('Updater manifest preflight failed')
    process.exitCode = 1
  }
}
