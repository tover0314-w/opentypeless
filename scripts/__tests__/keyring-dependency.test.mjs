import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'

const tauri = new URL('../../src-tauri/', import.meta.url)
const vendor = new URL('vendor/keyring/', tauri)

test('keyring uses the reviewed 3.6.3 library sources and encrypted sync backend', () => {
  const hash = createHash('sha256')
  for (const file of readdirSync(new URL('src/', vendor)).sort()) {
    hash.update(file).update('\0').update(readFileSync(new URL('src/' + file, vendor)))
  }
  assert.equal(hash.digest('hex'), '33f735b877852780757ee1f02382e5bd86f3195bdfb372d610ae46a41f6a5a92')
  const app = readFileSync(new URL('Cargo.toml', tauri), 'utf8')
  assert.match(app, /features = \["linux-native-sync-persistent", "crypto-rust"\]/)
  const manifest = readFileSync(new URL('Cargo.toml', vendor), 'utf8')
  assert.match(manifest, /^crypto-rust = \["dbus-secret-service\?\/crypto-rust"\]$/m)
  const packages = readFileSync(new URL('Cargo.lock', tauri), 'utf8').split('[[package]]')
  const keyring = packages.find((pkg) => /^name = "keyring"$/m.test(pkg))
  assert.match(keyring, /^version = "3\.6\.3"$/m)
  assert.doesNotMatch(keyring, /^source = /m)
  assert.match(keyring, /"dbus-secret-service"/)
  assert.doesNotMatch(keyring, /"secret-service"/)
})
