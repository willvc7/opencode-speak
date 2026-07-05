import { randomBytes } from "crypto";
import { Communicate } from "edge-tts-universal";
import { tmpdir } from "os";
import { join } from "path";
import { writeFile, unlink } from "fs/promises";
import type { TTSConfig } from "./config.js";
import { playAudio } from "./player.js";

export async function synthesize(text: string, config: TTSConfig): Promise<string> {
  if (!text.trim()) throw new Error("No text provided");

  const abortController = new AbortController();
  const timeoutMs = config.timeoutMs ?? 30000;

  const synthesizeWithCancel = async (): Promise<Uint8Array[]> => {
    const communicate = new Communicate(text, {
      voice: config.voice,
      rate: config.rate,
      volume: config.volume,
      pitch: config.pitch,
    });

    const buffers: Uint8Array[] = [];
    try {
      for await (const chunk of communicate.stream()) {
        if (abortController.signal.aborted) break;
        if (chunk.type === "audio" && chunk.data) {
          buffers.push(chunk.data);
        }
      }
    } catch (_err) {
      if (abortController.signal.aborted) throw new Error("TTS synthesis timeout", { cause: _err });
      throw _err;
    }
    if (abortController.signal.aborted) throw new Error("TTS synthesis timeout");
    return buffers;
  };

  const synthesizePromise = synthesizeWithCancel();
  // Prevent unhandled rejection when timeout wins the race
  synthesizePromise.catch(() => {});

  let timeoutId: ReturnType<typeof setTimeout> | undefined;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutId = setTimeout(() => {
      abortController.abort();
      reject(new Error("TTS synthesis timeout"));
    }, timeoutMs);
  });

  let buffers: Uint8Array[];
  try {
    buffers = await Promise.race([synthesizePromise, timeoutPromise]);
  } finally {
    clearTimeout(timeoutId);
  }

  if (buffers.length === 0) throw new Error("No audio data received from TTS");

  const audioBuffer = Buffer.concat(buffers.map((b) => Buffer.from(b)));
  const suffix = randomBytes(3).toString("hex");
  const tempFile = join(tmpdir(), `opencode-tts-${Date.now()}-${suffix}.mp3`);

  try {
    await writeFile(tempFile, audioBuffer);
  } catch (err) {
    await unlink(tempFile).catch(() => {});
    throw err;
  }

  try {
    await playAudio(tempFile);
  } catch (err) {
    await unlink(tempFile).catch(() => {});
    throw err;
  }

  return text;
}
