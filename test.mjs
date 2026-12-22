import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm, chmod, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { readKey, speak } from './speech.mjs'
import { tools, models } from './catalog.mjs'

async function fixture(t) {
  const dir = await mkdtemp(join(tmpdir(), 'speech-test-'))
  t.after(() => rm(dir, { recursive: true, force: true }))
  return { GEMINI_API_KEY: 'test-only', GEMINI_TTS_OUTPUT_DIR: dir }
}

test('language names, script variants, aliases, missing entries and model differences', () => {
  for (const language of ['Malayalam', 'ml-IN', 'മലയാളം', 'Bengali', 'English']) {
    assert.deepEqual(tools.list_models.run({ language }).models, models)
  }
  assert.deepEqual(tools.list_models.run({ language: 'Sindhi' }).models, [models[1]])
  assert.deepEqual(tools.list_models.run({ language: 'unknown' }).models, [])
  for (const model of models) {
    const names = tools.list_languages.run({ model }).languages
    assert(names.length > 100)
    for (const language of names) assert(tools.list_models.run({ language }).models.includes(model))
  }
  assert.equal(tools.list_voices.run({}).length, 30)
  assert.equal(tools.list_voices.run({ search: 'puck' })[0].style, 'Upbeat')
})

test('credential precedence, missing file and file permissions', async t => {
  const env = await fixture(t)
  const path = join(env.GEMINI_TTS_OUTPUT_DIR, 'test.key')
  env.GEMINI_API_KEY_FILE = path
  assert.equal(await readKey(env), 'test-only')
  delete env.GEMINI_API_KEY
  await assert.rejects(readKey(env), /GEMINI_API_KEY/)
  await writeFile(path, 'local-test\n', { mode: 0o600 })
  assert.equal(await readKey(env), 'local-test')
  if (process.platform !== 'win32') {
    await chmod(path, 0o644)
    await assert.rejects(readKey(env), /private/)
  }
})

test('invalid parameters fail before sending anything', async t => {
  const env = await fixture(t)
  for (const args of [{ text: '' }, { name: '../x' }, { voice: 'x/y' }, { key: 'value' }, { model: 'other' }]) {
    await assert.rejects(speak({ text: 'Hello', ...args }, env, assert.fail), /Check text/)
  }
})

test('Google request and private unique WAV files with synthetic audio', async t => {
  const env = await fixture(t)
  const wav = Buffer.from('524946462600000057415645666d74201000000001000100c05d000080bb00000200100064617461020000000000', 'hex')
  const stub = async (url, options) => {
    assert.equal(url, 'https://generativelanguage.googleapis.com/v1beta/interactions')
    assert.equal(options.headers['x-goog-api-key'], 'test-only')
    assert.equal(options.redirect, 'error')
    const body = JSON.parse(options.body)
    assert.equal(body.store, false)
    assert.equal(body.model, models[0])
    assert.equal(body.generation_config.speech_config[0].voice, 'Puck')
    const part = body.input[0].content[0]
    assert.equal(part.text, 'നമസ്കാരം')
    assert.equal(part.annotations[0].style, 'gentle')
    return Response.json({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: wav.toString('base64') }] }] })
  }
  const args = { text: 'നമസ്കാരം', style: 'gentle', name: 'sample' }
  const a = await speak(args, env, stub)
  const b = await speak(args, env, stub)
  assert.notEqual(a.path, b.path)
  assert.deepEqual(await readFile(a.path), wav)
  assert.equal(a.bytes, wav.length)
  assert(!JSON.stringify(a).includes('test-only'))
})

test('HTTP and malformed replies create no audio or secret-bearing errors', async t => {
  const env = await fixture(t)
  for (const reply of [new Response('test-only', { status: 429 }), Response.json({}),
    Response.json({ steps: [{ type: 'model_output', content: [{ type: 'audio', data: 'AAAA' }] }] })]) {
    await assert.rejects(speak({ text: 'Hello' }, env, async () => reply),
      e => !e.message.includes('test-only') && /429|No audio|WAV/.test(e.message))
  }
  assert.deepEqual(await readdir(env.GEMINI_TTS_OUTPUT_DIR), [])
})

test('a truncated RIFF file with a data tag cannot pass as a complete WAV', async t => {
  const env = await fixture(t)
  const truncated = Buffer.from('524946462600000057415645666d74201000000001000100c05d000080bb000002001000646174610200000000', 'hex')
  const stub = async () => Response.json({ steps: [
    { type: 'model_output', content: [{ type: 'audio', data: truncated.toString('base64') }] }
  ] })
  await assert.rejects(speak({ text: 'Hi' }, env, stub), /WAV/)
  assert.deepEqual(await readdir(env.GEMINI_TTS_OUTPUT_DIR), [])
})
