import { randomUUID } from 'node:crypto'
import { mkdir, open, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { isAbsolute, join } from 'node:path'
import { z } from 'zod'

import { models } from './catalog.mjs'
export const inputs = z.strictObject({
  text: z.string().trim().min(1).max(12000).describe('Words to speak. The model detects the language.'),
  model: z.enum(models).optional(),
  voice: z.string().regex(/^[A-Za-z]{1,48}$/).optional().describe('Prebuilt voice, e.g. Puck or Kore'),
  style: z.string().trim().min(1).max(1000).optional(),
  name: z.string().regex(/^[a-zA-Z0-9_-]{1,60}$/).optional().describe('Filename prefix only')
})

export const keyPath = join(homedir(), '.gemini-tts-mcp', 'api-key')
export async function readKey(env) {
  if (env.GEMINI_API_KEY?.trim()) return env.GEMINI_API_KEY.trim()
  const file = env.GEMINI_API_KEY_FILE || keyPath
  if (!isAbsolute(file)) throw Error('GEMINI_API_KEY_FILE must be an absolute path.')
  const handle = await open(file, 'r').catch(() => null)
  if (!handle) throw Error('Set GEMINI_API_KEY or run npm run configure in your own terminal.')
  try {
    const info = await handle.stat()
    if (!info.isFile() || info.size > 4096) throw Error('Invalid API key file.')
    if (process.platform !== 'win32' && ((info.mode & 0o077) || info.uid !== process.getuid())) {
      throw Error('The key file must belong to you and be private. Use chmod 600.')
    }
    const key = (await handle.readFile('utf8')).trim()
    if (!key || /\s/.test(key)) throw Error('Expected one API key in the key file.')
    return key
  } finally { await handle.close() }
}

export async function speak(args, env = process.env, request = fetch) {
  const parsed = inputs.safeParse(args)
  if (!parsed.success) throw Error('Check text, voice, model, style and output name.')
  const { text, model = models[0], voice = 'Puck', style, name = 'speech' } = parsed.data
  const dir = env.GEMINI_TTS_OUTPUT_DIR || join(homedir(), 'gemini-tts-audio')
  if (!isAbsolute(dir)) throw Error('Use an absolute GEMINI_TTS_OUTPUT_DIR.')
  const key = await readKey(env)
  const part = { type: 'text', text }
  if (style) part.annotations = [{ type: 'speech_metadata', style }]
  await mkdir(dir, { recursive: true, mode: 0o700 })
  let response
  try {
    response = await request('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(150000),
      headers: { 'x-goog-api-key': key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model, store: false,
        input: [{ type: 'user_input', content: [part] }],
        response_format: { type: 'audio' },
        generation_config: { speech_config: [{ voice }] }
      })
    })
  } catch {
    throw Error('Could not reach Gemini. Check network access and timeouts.')
  }
  if (!response.ok) {
    const hint = { 400: 'Check input, model, voice and key.', 401: 'Check your key.',
      403: 'Check key restrictions, project and region.', 429: 'Check quota. Try later.' }
    throw Error('Gemini HTTP ' + response.status + '. ' + (hint[response.status] || 'Check Gemini availability.'))
  }
  const json = await response.json().catch(() => null)
  const audio = json?.steps?.filter(s => s.type === 'model_output')
    .flatMap(s => s.content || []).findLast(p => p?.type === 'audio')
  if (typeof audio?.data !== 'string') throw Error('No audio in the Gemini response.')
  const wav = Buffer.from(audio.data, 'base64')
  if (!hasWaveAudio(wav)) throw Error('Expected WAV audio from Gemini.')
  const path = join(dir, name + '-' + randomUUID() + '.wav')
  await writeFile(path, wav, { flag: 'wx', mode: 0o600 })
  return { path, voice, model, bytes: wav.length }
}

// Gemini may add metadata chunks. Skip them, including RIFF's even-byte padding.
function hasWaveAudio(wav) {
  if (wav.length < 44 || wav.toString('ascii', 0, 4) !== 'RIFF' ||
      wav.toString('ascii', 8, 12) !== 'WAVE') return false
  const size = wav.readUInt32LE(4) + 8
  if (size > wav.length) return false
  let format = false
  for (let pos = 12; pos + 8 <= size;) {
    const type = wav.toString('ascii', pos, pos + 4)
    const length = wav.readUInt32LE(pos + 4)
    if (pos + 8 + length > size) return false
    if (type === 'fmt ' && length >= 16) format = true
    if (type === 'data') return format && length > 0
    pos += 8 + length + (length % 2)
  }
  return false
}
