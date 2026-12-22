import { tools } from './catalog.mjs'
const [, , kind, query] = process.argv
const field = { models: 'language', languages: 'model', voices: 'search' }[kind]
const tool = tools['list_' + kind]
const args = tool?.schema.safeParse(query ? { [field]: query } : {})
if (!args?.success) {
  console.error('Usage: node list.mjs models [language] | languages [model] | voices [search]')
  process.exitCode = 1
} else console.log(JSON.stringify(tool.run(args.data), null, 2))
