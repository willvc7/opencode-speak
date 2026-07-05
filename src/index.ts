import { tool, type Plugin } from "@opencode-ai/plugin";
import type { TTSConfig } from "./config.js";
import { DEFAULT_CONFIG } from "./config.js";
import { synthesize } from "./synthesizer.js";

const server: Plugin = async (_input, options?: Partial<TTSConfig>) => {
  const currentConfig: TTSConfig = { ...DEFAULT_CONFIG, ...options };
  return {
    tool: {
      speak: tool({
        description: "Convert text to speech and play through speakers.",
        args: {
          text: tool.schema.string().describe("The text to convert to speech"),
        },
        async execute(args) {
          try {
            await synthesize(args.text, currentConfig);
            return `Speech playback started (voice: ${currentConfig.voice})`;
          } catch (err) {
            return `TTS error: ${(err as Error).message}`;
          }
        },
      }),
    },
  };
};

export default { id: "opencode-speak", server };
