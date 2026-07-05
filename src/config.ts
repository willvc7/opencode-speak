export interface TTSConfig {
  voice: string;
  rate: string;
  volume: string;
  pitch: string;
  timeoutMs: number;
}

export const DEFAULT_CONFIG: TTSConfig = {
  voice: "zh-TW-HsiaoChenNeural",
  rate: "+0%",
  volume: "+0%",
  pitch: "+0Hz",
  timeoutMs: 30000,
};
