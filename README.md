# Gemini TTS MCP

Generate a WAV voiceover from your editor with the Gemini API. Choose the text, model, voice and delivery style. The server runs on your machine over standard input and output (stdio). Google synthesizes the audio using your API key.

**Only need one script?** [Copy this standalone coding prompt](NO-INSTALL.md). It uses Node.js built-ins and works independently of this repository.

## Ask your coding agent to set it up

Paste this into Claude Code, Codex, Grok Build or another agent with local terminal access.

```text
Set up https://github.com/nrknithin/gemini-tts-mcp as a local stdio MCP server.
Check for Node.js 22.21 or newer, npm and Git. Clone into a new folder outside
my project. If the folder already exists, inspect it first. Review the source
and lockfile, then run npm ci --ignore-scripts, npm test and npm run check.
Stop on failure. Use the absolute Node executable and absolute server.mjs path
to register gemini-tts in my current MCP client. Preserve existing settings.
If registration isn't supported, show the manual JSON or CLI instructions.
Never read, print, request or store my API key. Explain the private setup.
Verify list_models for Malayalam and list_voices for Puck offline. Tell me
where the server is installed and how to restart the client. Don't call
generate_speech until I ask you to send specific text to Google.
```

The MCP client starts the process when needed. This project has no hosted URL. Clients that accept only remote HTTP servers cannot run it directly. You can still [use the CLI](#use-the-cli).

## Manual installation

Install [Node.js 22.21 or newer](https://nodejs.org/) and Git, then run these commands.

```sh
git clone https://github.com/nrknithin/gemini-tts-mcp.git
cd gemini-tts-mcp
npm ci --ignore-scripts
npm test
npm run check
node -p "process.execPath"
node -p "require('path').resolve('server.mjs')"
```

The last two commands show the paths you’ll need for registration. The tests use mock audio. The connection check starts a real stdio server, checks the speech tool’s schema and calls the three discovery tools. Neither step uses quota or requires a key.

## Private key setup

Create a key in [Google AI Studio](https://aistudio.google.com/api-keys). Check which project owns it, its [quota and pricing](https://aistudio.google.com/docs/pricing#gemini-3.8-flash-lite-tts) and [regional availability](https://aistudio.google.com/docs/available-regions). A Google AI Pro subscription is separate from API billing. This client authenticates with an API key. It does not implement OAuth.

Choose **one** of the following approaches. Keep the key out of chat, command arguments, source files and client JSON.

### Environment variable

Inject `GEMINI_API_KEY` from a secret manager or enter it privately in your terminal. Start the client in that same environment. Some clients filter child process variables. Use a client’s secure environment forwarding or the file option if the server cannot inherit the key.

Bash on Linux, macOS or Git Bash

```bash
read -r -s -p 'Gemini API key: ' GEMINI_API_KEY
echo
export GEMINI_API_KEY
```

PowerShell 7

```powershell
$env:GEMINI_API_KEY = Read-Host 'Gemini API key' -MaskInput
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
```

Close the terminal afterwards to end the session. Processes launched from it may retain a copy until they exit.

### Personal key file

For a desktop app that cannot inherit your terminal environment, run `npm run configure` yourself in a private terminal in the cloned folder. Input is hidden. This writes a **plaintext** key under your home directory at `~/.gemini-tts-mcp/api-key`. It refuses to overwrite an existing file. On macOS and Linux the server expects your own file with mode 600. On Windows restrict access using your user profile’s permissions. Keep it out of synced or shared folders.

The server checks `GEMINI_API_KEY` first. Otherwise it reads the absolute file named by `GEMINI_API_KEY_FILE` or the personal file above. To rotate a key, replace the value securely, restart the client and revoke the old key in AI Studio. The first speech request checks Google access.

## Register the server

Replace the example paths with the paths printed during installation. Use the absolute Node executable in place of `node` when the client cannot find Node on PATH. Register once per client.

### Claude Code

```sh
claude mcp add --transport stdio --scope user gemini-tts -- node "/absolute/path/gemini-tts-mcp/server.mjs"
claude mcp get gemini-tts
```

### Codex CLI and IDE extension

```sh
codex mcp add gemini-tts -- node "/absolute/path/gemini-tts-mcp/server.mjs"
codex mcp list
```

### Grok Build CLI

```sh
grok mcp add gemini-tts -- node "/absolute/path/gemini-tts-mcp/server.mjs"
grok mcp doctor gemini-tts
```

### Claude Desktop, Grok Build Agents Window and other local clients

Merge this entry into the client's local MCP configuration. In Claude Desktop open Settings → Developer → Edit Config. In clients with a server form, use the command and args below. On Windows, use forward slashes in JSON paths or escape backslashes.

```json
{
  "mcpServers": {
    "gemini-tts": {
      "command": "node",
      "args": ["/absolute/path/gemini-tts-mcp/server.mjs"]
    }
  }
}
```

### VS Code

Run **MCP: Open User Configuration** from the Command Palette. Merge the entry into the existing `servers` object. Save, start the server and review the trust prompt.

```json
{
  "servers": {
    "gemini-tts": {
      "type": "stdio",
      "command": "node",
      "args": ["/absolute/path/gemini-tts-mcp/server.mjs"]
    }
  }
}
```

Restart your MCP client or open a fresh session. Ask it to **list the Gemini TTS models for Malayalam and show the style of the Puck voice**. When you’re ready to use quota, try this.

> Use generate_speech to say “നമസ്കാരം” in a warm, conversational tone with Puck. Save the WAV and tell me its path.

## Tools

| Tool | Input | Result |
| --- | --- | --- |
| `list_models` | Optional `language`, e.g. Malayalam or ml-IN | Matching TTS model IDs |
| `list_languages` | Optional `model` | Supported language and script entries |
| `list_voices` | Optional `search`, e.g. upbeat | Matching featured voices and styles |
| `generate_speech` | Required `text`, optional `voice`, `model`, `style`, `name` | Local path, byte count, model and voice |

Discovery uses a [dated catalog](catalog.json) from [Google’s speech generation guide](https://aistudio.google.com/docs/speech-generation). It does not query your account. If a locale code is unrecognized, try the full language name. Google detects the language from the input text. Supply the words in the language you want to hear.

## Use the CLI

Run from the cloned folder. The first three commands work offline. The fourth sends your UTF-8 text file to Google.

```sh
node list.mjs models ml-IN
node list.mjs languages gemini-3.8-flash-tts
node list.mjs voices upbeat
node speak.mjs --file script.txt --voice Puck --style "Warm and conversational"
```

You can also pipe a single line into the CLI.

```sh
echo 'Hello from Gemini.' | node speak.mjs --model gemini-3.8-flash-lite-tts --name intro
```

The defaults are `gemini-3.8-flash-lite-tts` and `Puck`. The alternative model is `gemini-3.8-flash-tts`. Set `GEMINI_TTS_OUTPUT_DIR` to an absolute directory to override `~/gemini-tts-audio`. Each run creates a unique file. The name is a prefix of up to 60 letters, digits, hyphens or underscores. The client accepts up to 12,000 text characters and 1,000 style characters. Google’s model limits also apply.

## Privacy and troubleshooting

- Only speech generation uses Google’s API. It sends the text, style and speech options to the [Interactions endpoint](https://generativelanguage.googleapis.com/v1beta/interactions) with `store: false`. Review [Google’s terms](https://aistudio.google.com/docs/terms) and your agent’s data policies before using sensitive text. Free-tier inputs may be used to improve products.
- A missing tool usually means the client needs a restart or an absolute executable path. Run `npm run check` from the clone. If you start `node server.mjs` by hand it will wait quietly for MCP input.
- For 400, verify your input, voice and model. For 401 or 403, check the [key and its restrictions](https://aistudio.google.com/docs/api-key). For 429, check quota before retrying.
- Remove the registration in your client to uninstall. The clone, generated WAV files and any private key file are separate. Revoke any key you no longer need.

An optional [agent skill](skills/gemini-tts/SKILL.md) describes when to call the tools. The server runs independently of it.

## License

[MIT](LICENSE). Keep the copyright and permission notice when redistributing the software. Google’s service terms apply separately. This is an independent project.
