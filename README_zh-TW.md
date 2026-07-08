# opencode-speak

<p align="center">
  <a href="https://github.com/willvc7/opencode-speak"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-willvc7/opencode--speak-blue?logo=github"></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-green"></a>
  <img alt="Node" src="https://img.shields.io/badge/node-%3E%3D18-brightgreen?logo=node.js">
</p>

[English](README-complete.md) | 繁體中文

這是 [OpenCode](https://opencode.ai) 的文字轉語音 (TTS) 插件，使用 Microsoft Edge TTS（透過 [edge-tts-universal](https://github.com/egoriyaa/edge-tts-universal)）。

## 功能特性

- 多平台音訊播放（macOS 使用 afplay，Windows/Linux 使用 ffplay）
- 可自訂語音、語速、音量與音調
- 音訊隊列 — 多個請求會依序播放
- 使用 TypeScript 編寫，核心 TTS 引擎與插件層乾淨分離

## 架構

```
src/
  config.ts       — TTSConfig 類型與預設值
  player.ts       — 音訊播放隊列
  synthesizer.ts  — 使用 edge-tts 進行 TTS 合成
  index.ts        — OpenCode 插件適配層
```

核心模組（`synthesizer.ts`、`player.ts`、`config.ts`）對 OpenCode 沒有依賴，可獨立重複使用。

## 必要條件

- **Node.js >= 18**
- **音訊播放器**：
  - **Windows/Linux**：`ffplay`（包含於 [FFmpeg](https://ffmpeg.org/)）。
    - *請確保 `ffmpeg` 已加入系統 PATH 環境變數。*
  - **macOS**：`afplay`（系統內建）。

## 安裝

將 repo 克隆到本機，安裝依賴，並編譯插件：

```bash
git clone https://github.com/willvc7/opencode-speak.git
cd opencode-speak
npm install
npm run build
```

將插件加入到 `opencode.json`（全域 `~/.config/opencode/opencode.json` 或專案 `opencode.json`）：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./opencode-speak"]
}
```

若要傳遞語音參數，請使用元組語法：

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

### 設定 `/speak` 斜線指令

插件會註冊一個**工具**，AI 模型可自動呼叫。若想讓 `/speak` 出現在 Desktop 的指令清單中（以便手動觸發），請加入指令定義：

**選項 A — Markdown 檔案（建議）：**

將 `commands/speak.md` 複製到 OpenCode 設定目錄：

```bash
# macOS / Linux
mkdir -p ~/.config/opencode/commands
cp commands/speak.md ~/.config/opencode/commands/speak.md

# Windows (PowerShell)
$null = New-Item -ItemType Directory -Force "$env:USERPROFILE\.config\opencode\commands"
copy commands\speak.md "$env:USERPROFILE\.config\opencode\commands\speak.md"
```

**選項 B — JSON 設定：**

在您的 `opencode.json` 中加入 `command` 區段：

```json
{
  "command": {
    "speak": {
      "template": "Call the speak tool to read aloud: $ARGUMENTS",
      "description": "將文字轉換為語音"
    }
  }
}
```

完成後重新啟動 OpenCode，即可在斜線指令清單中看到 `/speak`。

> **注意：** `/speak` 指令會展開為提示詞並發送給 AI，AI 再呼叫 `speak` 工具。這會消耗一次 LLM 往返。

## 使用方式

本插件有兩種運作方式：

### 1. AI 觸發（無需設定）

直接要求助手朗讀內容 — AI 會自動呼叫 `speak` 工具：

> *"請朗讀這段內容。"*
> *"朗讀這段文字。"*
> *"Can you pronounce this for me?"*

### 2. 手動透過 `/speak`（需先完成上方斜線指令設定）

完成斜線指令設定後，在聊天輸入框中輸入 `/speak`：

```
/speak 大家好，我現在正在說話！
/speak 大家好，這是一段中文語音測試。
```

### 安裝驗證

安裝完成後，您可以在對話中直接呼叫 `speak` 工具來驗證插件是否正常運作：

```
/speak "大家好，我現在正在說話！"
```

若能聽到聲音，表示插件設定正確。

## 使用場景

- **無障礙輔助**：將長篇文件或程式碼解釋朗讀出來。
- **多工處理**：在專注於其他任務時，聆聽助手的回應。
- **語言學習**：設定特定語言或口音的語音來練習聽力。

## 疑難排解

### `/speak` 未出現在指令清單中
- 請確認已完成[斜線指令設定](#設定-speak-斜線指令)
- 確認 `commands/speak.md` 存在於 OpenCode 設定目錄中
- 加入指令檔案後重新啟動 OpenCode

### AI 沒有發聲
1. **檢查依賴**：確認 `ffplay`（Windows/Linux）或 `afplay`（macOS）可在系統路徑中使用。
   - 在終端機測試：
       - `ffplay -version`（Windows/Linux）
       - `afplay`（macOS）
2. **權限**：確保您的終端機或編輯器擁有播放音訊的權限。
3. **日誌**：檢查 OpenCode 日誌，查看是否有與 `speak` 工具相關的錯誤訊息。

### 背景依賴安裝失敗
請參閱上方的[修正背景依賴安裝錯誤](#修正背景依賴安裝錯誤)一節。

## 配置

| 參數        | 預設值                   | 說明              |
|-----------|------------------------|-----------------|
| voice     | zh-TW-HsiaoChenNeural  | Edge TTS 語音名稱   |
| rate      | +0%                    | 語速              |
| volume    | +0%                    | 音量大小            |
| pitch     | +0Hz                   | 語音音調            |
| timeoutMs | 30000                  | 合成超時時間（毫秒）     |

## 開發

```bash
npm run build
npm test
```

## 貢獻

歡迎提交貢獻！請開啟 [issue](https://github.com/willvc7/opencode-speak/issues) 或提交 PR。

1. Fork 本倉庫
2. 建立您的功能分支（`git checkout -b feature/amazing-feature`）
3. 提交變更（`git commit -am 'feat: add amazing feature'`）
4. 推送到分支（`git push origin feature/amazing-feature`）
5. 開啟 Pull Request

## 授權

MIT
