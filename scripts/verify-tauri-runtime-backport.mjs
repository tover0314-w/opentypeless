import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const vendor = resolve(root, 'src-tauri/vendor/tauri-runtime-wry')
const expectedDigest = 'da75c3ac9945b17e1fb2c68782a6bb6c16749bade3f08ae8571797d5b0a76e0d'
const hash = createHash('sha256')

function collect(directory) {
  return readdirSync(directory).sort().flatMap((name) => {
    const path = resolve(directory, name)
    const stat = lstatSync(path)
    if (stat.isSymbolicLink()) throw new Error('Tauri runtime vendor tree contains a symlink')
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
  throw new Error(`Tauri runtime backport content verification failed: ${digest}`)
}
const lock = readFileSync(resolve(root, 'src-tauri/Cargo.lock'), 'utf8')
const entries = lock.split('[[package]]').filter((block) => /^name = "tauri-runtime-wry"$/m.test(block))
if (entries.length !== 1 || !/^version = "2.12.5"$/m.test(entries[0]) || /^source = /m.test(entries[0])) {
  throw new Error('Cargo lock must select only the reviewed local Tauri runtime backport')
}
const manifest = readFileSync(resolve(root, 'src-tauri/Cargo.toml'), 'utf8')
const patches = manifest.split('[patch.crates-io]')[1]?.split(/\n\[/)[0]
if (!/^tauri-runtime-wry = \{ path = "vendor\/tauri-runtime-wry" \}$/m.test(patches ?? '')) {
  throw new Error('Cargo manifest must route Tauri runtime to the reviewed local backport')
}
console.log('Reviewed Tauri ownership backport tree and local Cargo resolution verified')
