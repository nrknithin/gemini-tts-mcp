import data from './catalog.json' with { type: 'json' }
import { z } from 'zod'

export const models = ['gemini-3.8-flash-lite-tts', 'gemini-3.8-flash-tts']
const aliases = {
  ml: 'malayalam', 'മലയാളം': 'malayalam', hi: 'hindi', ta: 'tamil', te: 'telugu',
  kn: 'kannada', en: 'english', bn: 'bangla', bengali: 'bangla', mr: 'marathi',
  gu: 'gujarati', pa: 'punjabi', or: 'odia', as: 'assamese', sd: 'sindhi'
}
export const tools = {
  list_models: {
    description: 'Find supported TTS models by language name or common locale such as ml-IN. Offline documentation snapshot.',
    schema: z.strictObject({ language: z.string().trim().min(1).max(80).optional() }),
    run({ language }) {
      const query = language?.toLowerCase()
      const term = aliases[query] || (query?.match(/^[a-z]{2}(-[a-z]{2})?$/) && aliases[query.slice(0, 2)]) || query
      const matched = Object.entries(data.flashLanguagesWithLiteFlag)
        .filter(([lang]) => !term || lang.toLowerCase().split(' (')[0] === term || lang.toLowerCase() === term)
      return {
        checked: data.checked, source: data.source + '#languages',
        matches: language ? matched.map(([name]) => name) : undefined,
        models: models.filter((_, i) => matched.some(([, lite]) => i === 1 || lite)),
        note: !matched.length ? 'No entry found. Try a language name from list_languages.' :
          'Flash-Lite for quick speech, Flash for nuanced delivery. Availability depends on your account.'
      }
    }
  },
  list_languages: {
    description: 'List language and script entries for a supported model. Defaults to Flash-Lite. Offline.',
    schema: z.strictObject({ model: z.enum(models).optional() }),
    run({ model = models[0] }) {
      const languages = Object.entries(data.flashLanguagesWithLiteFlag)
        .filter(([, lite]) => model === models[1] || lite).map(([name]) => name)
      return { checked: data.checked, model, languages }
    }
  },
  list_voices: {
    description: 'Browse the 30 featured prebuilt voices by name or delivery style. Offline.',
    schema: z.strictObject({ search: z.string().trim().min(1).max(60).optional() }),
    run({ search = '' }) {
      return Object.entries(data.featuredVoices)
        .filter(row => row.join(' ').toLowerCase().includes(search.toLowerCase()))
        .map(([voice, style]) => ({ voice, style }))
    }
  }
}
