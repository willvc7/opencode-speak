import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { EventEmitter } from "events";
import type { PlayerConfig } from "../src/player.js";

vi.mock("child_process", () => ({
  spawn: vi.fn(),
}));

vi.mock("fs", () => ({
  unlinkSync: vi.fn(),
}));

vi.mock("fs/promises", () => ({
  unlink: vi.fn().mockResolvedValue(undefined),
}));

import { AudioPlayer } from "../src/player.js";
import { spawn } from "child_process";

const FFPLAY_CONFIG: PlayerConfig = {
  cmd: "ffplay",
  args: ["-nodisp", "-autoexit", "-loglevel", "quiet"],
};

const AFPLAY_CONFIG: PlayerConfig = {
  cmd: "afplay",
  args: [],
};

function mockChild() {
  const child = new EventEmitter() as any;
  return child;
}

describe("AudioPlayer", () => {
  let player: AudioPlayer;

  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should spawn player with configured cmd and args", () => {
    const child = mockChild();
    vi.mocked(spawn).mockReturnValue(child);
    player = new AudioPlayer(FFPLAY_CONFIG);

    player.play("/tmp/test.mp3");

    expect(spawn).toHaveBeenCalledWith("ffplay", ["-nodisp", "-autoexit", "-loglevel", "quiet", "/tmp/test.mp3"], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
  });

  it("should work with afplay on darwin config", () => {
    const child = mockChild();
    vi.mocked(spawn).mockReturnValue(child);
    player = new AudioPlayer(AFPLAY_CONFIG);

    player.play("/tmp/test.mp3");

    expect(spawn).toHaveBeenCalledWith("afplay", ["/tmp/test.mp3"], {
      detached: true,
      stdio: "ignore",
      windowsHide: true,
    });
  });

  it("should play queued files sequentially", () => {
    const child1 = mockChild();
    const child2 = mockChild();
    vi.mocked(spawn).mockReturnValueOnce(child1).mockReturnValueOnce(child2);
    player = new AudioPlayer(FFPLAY_CONFIG);

    player.play("/tmp/first.mp3");
    player.play("/tmp/second.mp3");

    expect(spawn).toHaveBeenCalledTimes(1);

    child1.emit("exit", 0);

    expect(spawn).toHaveBeenCalledTimes(2);
    expect(spawn).toHaveBeenLastCalledWith(
      "ffplay",
      ["-nodisp", "-autoexit", "-loglevel", "quiet", "/tmp/second.mp3"],
      expect.any(Object),
    );
  });

  it("should continue queue after subprocess error", () => {
    const child1 = mockChild();
    const child2 = mockChild();
    vi.mocked(spawn).mockReturnValueOnce(child1).mockReturnValueOnce(child2);
    player = new AudioPlayer(FFPLAY_CONFIG);

    player.play("/tmp/first.mp3");
    player.play("/tmp/second.mp3");

    child1.emit("error", new Error("ENOENT"));

    expect(spawn).toHaveBeenCalledTimes(2);
    expect(spawn).toHaveBeenLastCalledWith(
      "ffplay",
      ["-nodisp", "-autoexit", "-loglevel", "quiet", "/tmp/second.mp3"],
      expect.any(Object),
    );
  });

  it("should handle spawn throw gracefully", () => {
    vi.mocked(spawn).mockImplementation(() => {
      throw new Error("spawn failed");
    });
    player = new AudioPlayer(FFPLAY_CONFIG);

    player.play("/tmp/test.mp3");

    expect(spawn).toHaveBeenCalledTimes(1);
  });

  it("should log error and not crash when no player configured", () => {
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    player = new AudioPlayer(null);

    player.play("/tmp/test.mp3");

    expect(consoleSpy).toHaveBeenCalledWith(expect.stringContaining("No supported audio player found"));
    expect(spawn).not.toHaveBeenCalled();
  });
});
