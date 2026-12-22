# Generate a voiceover without installing this project

Paste the following into a coding agent with terminal access. You need Node.js 22 or newer and your own Gemini API access. You can use this prompt independently of the MCP server.

```text
Create one local file called speak.mjs using only Node.js 22+ built-ins. Don't clone a repository or install packages. Show me your code before running anything live.

Read UTF-8 text from stdin. Reject empty input. Allow --voice, --model and optional --style. Read GEMINI_API_KEY only from the environment. Never ask me to paste it here, log it, or write it to disk.

Use fetch to POST to this fixed URL only, with redirect: "error" and a 90-second timeout.
https://generativelanguage.googleapis.com/v1beta/interactions

Set Content-Type to application/json and x-goog-api-key to the environment value. Start with this JSON body and substitute the stdin text and chosen options at runtime.

{
  "model": "gemini-3.8-flash-lite-tts",
  "store": false,
  "input": [{
    "type": "user_input",
    "content": [{"type": "text", "text": "Hello!"}]
  }],
  "response_format": {"type": "audio"},
  "generation_config": {
    "speech_config": [{"voice": "Puck"}]
  }
}

If --style is supplied, add annotations: [{type: "speech_metadata", style: style}] to the text content object. Use JSON.stringify for the request.

On success, look in steps with type model_output. Find the last audio item in their content arrays. Decode its data from base64. Verify RIFF, WAVE and a nonempty data chunk. Save a new voice-<UUID>.wav with exclusive creation in the current directory and print the path. Do not add another header.

On failure, report just the reason or HTTP status without dumping headers, bodies or secrets. Test with mocked responses for valid audio, bad audio and a 429. Show me how to run it with Malayalam input. Stop before sending any real request.
```

Review the generated file before running it. Check that only the Google endpoint above receives text or credentials. An agent can generate different code on each run.

Get a key from [Google AI Studio](https://aistudio.google.com/api-keys). See [environment setup](README.md#private-key-setup). Google receives the text for synthesis. Quotas and pricing depend on your project.
