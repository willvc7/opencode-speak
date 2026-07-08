# opencode-speak

<p align="center">
  <a href="https://github.com/willvc7/opencode-speak"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-willvc7/opencode--speak-blue?logo=github"></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-green"></a>
  <img alt="Node" src="https://img.shields.io/badge/node-%3E%3D18-brightgreen?logo=node.js">
</p>

English | [繁體中文](README_zh-TW.md)

Text-to-Speech plugin for [OpenCode](https://opencode.ai), using Microsoft Edge TTS via [edge-tts-universal](https://github.com/egoriyaa/edge-tts-universal).

## Features

- Multi-platform audio playback (afplay on macOS, ffplay on Windows/Linux)
- Configurable voice, rate, volume, and pitch
- Audio queue — multiple requests play sequentially
- Written in TypeScript with clean separation between core TTS engine and plugin layer

## Architecture

```
src/
  config.ts       — TTSConfig type and defaults
  player.ts       — audio playback queue
  synthesizer.ts  — TTS synthesis via edge-tts
  index.ts        — OpenCode plugin adapter
```

The core modules (`synthesizer.ts`, `player.ts`, `config.ts`) have zero dependency on OpenCode and can be reused independently.

## Prerequisites

- **Node.js >= 18**
- **Audio Player**:
  - **Windows/Linux**: `ffplay` (included with [FFmpeg](https://ffmpeg.org/)).
    - *Ensure `ffmpeg` is added to your system PATH.*
  - **macOS**: `afplay` (built-in).

## Install

Clone the repo to your local machine, install dependencies, and build the plugin:

```bash
git clone https://github.com/willvc7/opencode-speak.git
cd opencode-speak
npm install
npm run build
```

Add the plugin to `opencode.json` (global `~/.config/opencode/opencode.json` or project `opencode.json`):

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./opencode-speak"]
}
```

To pass voice parameters, use the tuple syntax:

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": [
    ["./opencode-speak", {
      "voice": "zh-TW-HsiaoChenNeural",
      "rate": "+0%",
      "volume": "+0%",
      "pitch": "+0Hz"
    }]
  ]
}
```

### Setting up the `/speak` slash command

The plugin registers a **tool** that the AI model can call automatically. To also make `/speak` appear in the Desktop command list (so you can trigger it manually), add a command definition:

**Option A — Markdown file (recommended):**

Copy `commands/speak.md` to your OpenCode config directory:

```bash
# macOS / Linux
mkdir -p ~/.config/opencode/commands
cp commands/speak.md ~/.config/opencode/commands/speak.md

# Windows (PowerShell)
$null = New-Item -ItemType Directory -Force "$env:USERPROFILE\.config\opencode\commands"
copy commands\speak.md "$env:USERPROFILE\.config\opencode\commands\speak.md"
```

**Option B — JSON config:**

Add a `command` section to your `opencode.json`:

```json
{
  "command": {
    "speak": {
      "template": "Call the speak tool to read aloud: $ARGUMENTS",
      "description": "Convert text to speech"
    }
  }
}
```

After this, restart OpenCode. You will see `/speak` in the slash command list.

> **Note:** The `/speak` command expands into a prompt and sends it to the AI, which then calls the `speak` tool. This uses one LLM round-trip.

## Usage

This plugin works in two ways:

### 1. AI-triggered (no setup needed)

Simply ask the assistant to read something aloud — the AI will automatically call the `speak` tool:

> *"Please read this out loud."*
> *"朗讀這段文字。"*
> *"Can you pronounce this for me?"*

### 2. Manual via `/speak` (requires slash command setup above)

After completing the slash command setup, type `/speak` in the chat input:

```
/speak Hello, I am now speaking!
/speak 大家好，這是一段中文語音測試。
```

### Verification

After installation, you can verify that the plugin is working by calling the `speak` tool directly in a conversation:

```
/speak "Hello, I am now speaking!"
```

If you hear audio, the plugin is configured correctly.

## Use Cases

- **Accessibility**: Have long documentation or code explanations read aloud.
- **Multitasking**: Listen to assistant responses while focusing on other tasks.
- **Language Learning**: Configure the voice to specific languages/accents to practice listening.

## Troubleshooting

### `/speak` does not appear in the command list
- Ensure you have completed the [slash command setup](#setting-up-the-speak-slash-command)
- Verify `commands/speak.md` exists in your OpenCode config directory
- Restart OpenCode after adding the command file

### The AI does not speak
1. **Check Dependencies**: Ensure `ffplay` (Windows/Linux) or `afplay` (macOS) is available in your system path.
   - Test in your terminal:
       - `ffplay -version` (Windows/Linux)
       - `afplay` (macOS)
2. **Permissions**: Ensure your terminal or editor has permission to play audio.
3. **Logs**: Check the OpenCode logs for any error messages related to the `speak` tool.

### Background dependency install failed
See the [fixing background dependency errors](#fixing-background-dependency-errors) section above.

## Configuration

| Param     | Default                | Description |
|-----------|------------------------|-------------|
| voice     | zh-TW-HsiaoChenNeural  | Edge TTS voice name |
| rate      | +0%                    | Speaking rate |
| volume    | +0%                    | Volume level |
| pitch     | +0Hz                   | Voice pitch |
| timeoutMs | 30000                  | Synthesis timeout in milliseconds |

## Development

```bash
npm run build
npm test
```

## Contributing

Contributions are welcome! Please open an [issue](https://github.com/willvc7/opencode-speak/issues) or submit a PR.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -am 'feat: add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT
