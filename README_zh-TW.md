# opencode-speak

<p align="center">
  <a href="https://github.com/willvc7/opencode-speak"><img alt="GitHub" src="https://img.shields.io/badge/GitHub-willvc7/opencode--speak-blue?logo=github"></a>
  <a href="LICENSE"><img alt="License" src="https://img.shields.io/badge/license-MIT-green"></a>
  <img alt="Node" src="https://img.shields.io/badge/node-%3E%3D18-brightgreen?logo=node.js">
</p>

[English](README.md) | 繁體中文

這是 [OpenCode](https://opencode.ai) 的文字轉語音 (TTS) 插件，使用 Microsoft Edge TTS (透過 [edge-tts-universal](https://github.com/egoriyaa/edge-tts-universal))。

## 功能特性

- 多平台音訊播放（macOS 使用 afplay，Windows/Linux 使用 ffplay）
- 可自訂語音、語速、音量與音調
- 音訊隊列 — 多個請求會依序播放
- 使用 TypeScript 編寫，核心 TTS 引擎與插件層分離

## 架構

```
src/
  config.ts       — TTSConfig 類型與預設值
  player.ts       — 音訊播放隊列
  synthesizer.ts  — 使用 edge-tts 進行合成
  index.ts        — OpenCode 插件介面
```

核心模組 (`synthesizer.ts`, `player.ts`, `config.ts`) 對 OpenCode 沒有依賴，可以獨立重複使用。

## 必要條件

- **Node.js >= 18**
- **音訊播放器**:
  - **Windows/Linux**: `ffplay` (包含在 [FFmpeg](https://ffmpeg.org/) 中)。
    - *確保 `ffmpeg` 已加入系統 PATH 環境變數。*
  - **macOS**: `afplay` (系統內建)。

## 安裝

將 repo 克隆到本地機器，安裝依賴，並編譯插件：

```bash
git clone https://github.com/willvc7/opencode-speak.git
cd opencode-speak
npm install
npm run build
```

將插件加入到 `opencode.json` (全域設定 `~/.config/opencode/opencode.json` 或專案設定 `opencode.json`)：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "plugin": ["./opencode-speak"]
}
```

若要傳遞語音參數，請使用元組 (tuple) 語法：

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

## 使用方式

在 OpenCode 對話中，直接要求助手將回應朗讀出來（例如：「請朗讀此內容」）。`speak` 工具將會自動觸發。

### 安裝驗證
安裝完成後，您可以在對話中直接呼叫 `speak` 工具來驗證插件是否正常運作：

```
/speak "你好，我現在正在說話！"
```
如果能聽到聲音，表示插件設定正確。

## 使用場景

- **無障礙輔助**：將長篇文件或程式碼解釋朗讀出來。
- **多工處理**：在專注於其他任務時，聆聽助手的回應。
- **語言學習**：設定特定語言/口音的語音來練習聽力。

## 疑難排解

如果助手沒有發聲：
1.  **檢查依賴**：確保 `ffplay` (Windows/Linux) 或 `afplay` (macOS) 可在系統路徑中使用。
    - 在終端機測試：
        - `ffplay -version` (Windows/Linux)
        - `afplay` (macOS)
2.  **權限**：確保您的終端機或編輯器擁有播放音訊的權限。
3.  **日誌**：檢查 OpenCode 日誌，查看是否有與 `speak` 工具相關的錯誤訊息。

## 配置

| 參數        | 預設值                   | 說明            |
| --------- | --------------------- | ------------- |
| voice     | zh-TW-HsiaoChenNeural | Edge TTS 語音名稱 |
| rate      | +0%                   | 語速            |
| volume    | +0%                   | 音量大小          |
| pitch     | +0Hz                  | 語音音調          |
| timeoutMs | 30000                 | 合成超時時間 (毫秒)   |

## 開發

```bash
npm run build
npm test
```

## 貢獻

歡迎提交貢獻！請開啟 [issue](https://github.com/willvc7/opencode-speak/issues) 或提交 PR。

1. Fork 本倉庫
2. 建立您的功能分支 (`git checkout -b feature/amazing-feature`)
3. 提交變更 (`git commit -am 'feat: add amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 開啟 Pull Request

## 授權

MIT
