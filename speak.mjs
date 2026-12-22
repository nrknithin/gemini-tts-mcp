import { parseArgs } from 'node:util'
import { readFile } from 'node:fs/promises'
import { speak } from './speech.mjs'

try {
  const options = Object.fromEntries(['file', 'voice', 'style', 'model', 'name'].map(k => [k, { type: 'string' }]))
  const { file, ...args } = parseArgs({ options }).values
  if (!file && process.stdin.isTTY) throw Error('Use --file script.txt or pipe UTF-8 text into stdin.')
  const text = file ? await readFile(file, 'utf8') : await (async () => {
    process.stdin.setEncoding('utf8')
    let data = ''
    for await (const chunk of process.stdin) data += chunk
    return data
  })()
  console.log(JSON.stringify(await speak({ ...args, text })))
} catch (error) {
  console.error(error.code?.startsWith('ERR_PARSE_ARGS') ? 'Use --file, --voice, --style, --model or --name.' : error.message)
  process.exitCode = 1
}
