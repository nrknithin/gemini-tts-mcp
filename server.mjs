import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js'
import { tools } from './catalog.mjs'
import { inputs, speak } from './speech.mjs'

const server = new McpServer({ name: 'gemini-tts', version: '1.0.0' })
for (const [name, tool] of Object.entries(tools)) {
  server.registerTool(name, {
    description: tool.description, inputSchema: tool.schema,
    annotations: { readOnlyHint: true, openWorldHint: false }
  }, async args => ({ content: [{ type: 'text', text: JSON.stringify(tool.run(args)) }] }))
}
server.registerTool('generate_speech', {
  description: 'Send text and optional delivery style to the Gemini API using local credentials. Saves a local WAV and returns its path, voice, model and byte count. Uses API quota.',
  inputSchema: inputs,
  annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false, openWorldHint: true }
}, async args => {
  try {
    return { content: [{ type: 'text', text: JSON.stringify(await speak(args)) }] }
  } catch (error) {
    return { isError: true, content: [{ type: 'text', text: error.message }] }
  }
})
await server.connect(new StdioServerTransport())
