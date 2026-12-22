import { createInterface } from 'node:readline/promises'
import { Writable } from 'node:stream'
import { dirname } from 'node:path'
import { mkdir, writeFile } from 'node:fs/promises'
import { keyPath } from './speech.mjs'

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Run this in your own interactive terminal.')
  process.exit(1)
}
console.log('Create a key at https://aistudio.google.com/api-keys')
console.log('This stores a plaintext key in your user profile at ' + keyPath)
console.log('Use a secret manager instead if you do not want a file. Ctrl+C cancels.')
const hidden = new Writable({ write(_, __, done) { done() } })
const rl = createInterface({ input: process.stdin, output: hidden, terminal: true, historySize: 0 })
rl.once('SIGINT', () => { rl.close(); process.exitCode = 130 })
try {
  process.stdout.write('API key (hidden): ')
  const key = (await rl.question('')).trim()
  if (!key || /\s/.test(key)) throw Error('Provide one key without spaces.')
  await mkdir(dirname(keyPath), { recursive: true, mode: 0o700 })
  await writeFile(keyPath, key + '\n', { flag: 'wx', mode: 0o600 })
  console.log('\nSaved. The first speech request checks the key with Google.')
} catch (err) {
  console.error(err.code === 'EEXIST' ? '\nKey file already exists. No changes made.' : '\nCould not save the key.')
  process.exitCode = 1
} finally { rl.close() }
