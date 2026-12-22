import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'

const client = new Client({ name: 'install-check', version: '1.0.0' })
const transport = new StdioClientTransport({
  command: process.execPath, args: [fileURLToPath(new URL('./server.mjs', import.meta.url))]
})
try {
  await client.connect(transport)
  const { tools } = await client.listTools()
  const tool = tools.find(t => t.name === 'generate_speech')
  assert(tool)
  assert.deepEqual(Object.keys(tool.inputSchema.properties).sort(), ['model', 'name', 'style', 'text', 'voice'])
  for (const [name, args, expected] of [
    ['list_models', { language: 'ml-IN' }, 'gemini-3.8-flash-lite-tts'],
    ['list_languages', {}, 'Malayalam'], ['list_voices', { search: 'upbeat' }, 'Puck']
  ]) {
    const result = await client.callTool({ name, arguments: args })
    assert(!result.isError && result.content[0].text.includes(expected))
  }
  console.log('Connected to all four tools over stdio. No API request made.')
} finally { await client.close() }
