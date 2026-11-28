import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../../', import.meta.url))

test('glib override applies the upstream mutable output pointer fix without changing its API version', () => {
  const manifest = readFileSync(resolve(root, 'src-tauri/Cargo.toml'), 'utf8')
  assert.match(manifest, /\[patch\.crates-io\]\s+glib = \{ path = "vendor\/glib" \}/)
  const vendored = readFileSync(resolve(root, 'src-tauri/vendor/glib/Cargo.toml'), 'utf8')
  assert.match(vendored, /version = "0\.18\.5"/)
  const source = readFileSync(resolve(root, 'src-tauri/vendor/glib/src/variant_iter.rs'), 'utf8')
  const implementation = source.split('fn impl_get(')[1].split("impl<'a> Iterator")[0]
  assert.match(implementation, /let mut p: \*mut libc::c_char/)
  assert.match(implementation, /&mut p,/)
  assert.doesNotMatch(implementation, /&p,/)
  const ci = readFileSync(resolve(root, '.github/workflows/ci.yml'), 'utf8')
  assert.match(ci, /node --test scripts\/__tests__\/glib-backport\.test\.mjs/)
  assert.match(ci, /node scripts\/verify-glib-backport\.mjs/)
  assert.match(ci, /cargo audit --file src-tauri\/Cargo\.lock --deny unsound/)
})
