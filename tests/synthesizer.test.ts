import { describe, it, expect, vi, beforeEach } from "vitest";
import { synthesize } from "../src/synthesizer.js";
import { DEFAULT_CONFIG } from "../src/config.js";

vi.mock("edge-tts-universal", () => {
  const mockCommunicate = vi.fn();
  return {
    Communicate: mockCommunicate,
  };
});

vi.mock("fs/promises", () => ({
  writeFile: vi.fn(),
  unlink: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("../src/player.js", () => ({
  playAudio: vi.fn(),
}));

import { Communicate } from "edge-tts-universal";
import { writeFile, unlink } from "fs/promises";
import { playAudio } from "../src/player.js";

describe("synthesize", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should throw on empty text", async () => {
    await expect(synthesize("", DEFAULT_CONFIG)).rejects.toThrow("No text provided");
    await expect(synthesize("   ", DEFAULT_CONFIG)).rejects.toThrow("No text provided");
  });

  it("should throw when no audio chunks received", async () => {
    const mockStream = (async function* () {
      yield { type: "text", data: Buffer.from("hello") };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    await expect(synthesize("hello", DEFAULT_CONFIG)).rejects.toThrow("No audio data received from TTS");
  });

  it("should return input text on success", async () => {
    const mockStream = (async function* () {
      yield { type: "audio", data: new Uint8Array([0, 1, 2]) };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    const result = await synthesize("hello", DEFAULT_CONFIG);
    expect(result).toBe("hello");
  });

  it("should throw on timeout", async () => {
    const hangingStream = (async function* () {
      await new Promise(() => {}); // never resolves
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => hangingStream,
        }) as any,
    );

    const config = { ...DEFAULT_CONFIG, timeoutMs: 10 };
    await expect(synthesize("hello", config)).rejects.toThrow("TTS synthesis timeout");
  }, 5000);

  it("should pass options to Communicate constructor", async () => {
    const mockStream = (async function* () {
      yield { type: "audio", data: new Uint8Array([0, 1, 2]) };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    await synthesize("hello", DEFAULT_CONFIG);

    expect(Communicate).toHaveBeenCalledWith("hello", expect.objectContaining({ voice: DEFAULT_CONFIG.voice }));
  });

  it("should clean up temp file on writeFile failure", async () => {
    const mockStream = (async function* () {
      yield { type: "audio", data: new Uint8Array([0, 1, 2]) };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    vi.mocked(writeFile).mockRejectedValueOnce(new Error("Disk full"));

    await expect(synthesize("hello", DEFAULT_CONFIG)).rejects.toThrow("Disk full");
    expect(unlink).toHaveBeenCalled();
  });

  it("should clean up temp file on playAudio failure", async () => {
    const mockStream = (async function* () {
      yield { type: "audio", data: new Uint8Array([0, 1, 2]) };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    vi.mocked(playAudio).mockRejectedValueOnce(new Error("Player not found"));

    await expect(synthesize("hello", DEFAULT_CONFIG)).rejects.toThrow("Player not found");
    expect(unlink).toHaveBeenCalled();
  });

  it("should concatenate multiple audio chunks", async () => {
    const mockStream = (async function* () {
      yield { type: "audio", data: new Uint8Array([1, 2]) };
      yield { type: "audio", data: new Uint8Array([3, 4]) };
      yield { type: "audio", data: new Uint8Array([5, 6]) };
    })();

    vi.mocked(Communicate).mockImplementation(
      () =>
        ({
          stream: () => mockStream,
        }) as any,
    );

    const result = await synthesize("hello", DEFAULT_CONFIG);
    expect(result).toBe("hello");
    expect(writeFile).toHaveBeenCalled();
    // Verify the buffer passed to writeFile has concatenated data
    const writeFileCall = vi.mocked(writeFile).mock.calls[0];
    const writtenBuffer = writeFileCall[1] as Buffer;
    expect(writtenBuffer).toEqual(Buffer.from([1, 2, 3, 4, 5, 6]));
  });
});
