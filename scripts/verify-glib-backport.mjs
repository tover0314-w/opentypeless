import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, lstatSync } from 'node:fs'
import { resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const vendor = resolve(root, 'src-tauri/vendor/glib')
const expectedDigest = '0aef86c6e12f6ee4eebfec75d1417c65d9cd69fecfb54ae99bd032cd1015879a'
const hash = createHash('sha256')

function collect(directory) {
  return readdirSync(directory).sort().flatMap((name) => {
    const path = resolve(directory, name)
    const stat = lstatSync(path)
    if (stat.isSymbolicLink()) throw new Error('GLib vendor tree contains a symlink')
    return stat.isDirectory() ? collect(path) : [path]
  })
}

for (const path of collect(vendor)) {
  hash.update(relative(vendor, path).split('\\').join('/'))
  hash.update('\0')
  hash.update(readFileSync(path))
  hash.update('\0')
}
const digest = hash.digest('hex')
if (digest !== expectedDigest) {
  throw new Error(`GLib backport content verification failed: ${digest}`)
}
const lock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8')
const entry = lock.split('[[package]]').find((block) => /^name = "glib"$/m.test(block))
if (!entry || !/^version = "0.18.5"$/m.test(entry) || /^source = /m.test(entry)) {
  throw new Error('Cargo lock must select the reviewed local GLib backport')
}
console.log('Reviewed GLib backport tree and local Cargo resolution verified')
