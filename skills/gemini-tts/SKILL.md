---
name: gemini-tts
description: Generate a WAV voiceover with the local Gemini TTS MCP when the user wants to synthesize speech or compare available languages and prebuilt voices.
---

Use the registered Gemini TTS tools. Search for their names if the client prefixes them.

1. For language questions, call `list_models` with the requested language, then `list_languages` for a particular model if useful. The catalog is a dated documentation snapshot. A missing match is inconclusive.
2. Use `list_voices` for featured voice options. Default to Puck and Flash-Lite when compatible. Voice style does not guarantee a regional accent.
3. For a speech request, use the supplied wording and script. Preserve pronunciation cues and language. The text and optional delivery style go to Google and use the user's quota. Confirm before transmitting sensitive or unapproved material. Never request a key in chat. If needed, point to the private setup in the README.
4. Call `generate_speech` with text and optional model, voice, style and safe filename prefix. Return the WAV path and chosen settings. Report errors as errors. Avoid duplicate paid calls.
