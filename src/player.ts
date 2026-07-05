import { spawn, type ChildProcess } from "child_process";
import { unlink } from "fs/promises";
import { unlinkSync } from "fs";

export interface PlayerConfig {
  cmd: string;
  args: string[];
}

const PLAYER_CANDIDATES: PlayerConfig[] = [
  { cmd: "ffplay", args: ["-nodisp", "-autoexit", "-loglevel", "quiet"] },
  { cmd: "paplay", args: [] },
  { cmd: "aplay", args: [] },
  { cmd: "gst-play-1.0", args: ["--quiet"] },
];

const COMMAND_CACHE_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CacheEntry {
  found: boolean;
  timestamp: number;
}

const _commandCache = new Map<string, CacheEntry>();

function checkCommand(cmd: string): Promise<boolean> {
  const cached = _commandCache.get(cmd);
  if (cached !== undefined && Date.now() - cached.timestamp < COMMAND_CACHE_TTL_MS) {
    return Promise.resolve(cached.found);
  }

  return new Promise((resolve) => {
    const isWin = process.platform === "win32";
    const child = spawn(isWin ? "where" : "which", [cmd], { stdio: "ignore", timeout: 2000 });
    child.on("exit", (code) => {
      const found = code === 0;
      _commandCache.set(cmd, { found, timestamp: Date.now() });
      resolve(found);
    });
    child.on("error", () => {
      _commandCache.set(cmd, { found: false, timestamp: Date.now() });
      resolve(false);
    });
  });
}

export async function detectPlayer(): Promise<PlayerConfig | null> {
  if (process.platform === "darwin") {
    return (await checkCommand("afplay")) ? { cmd: "afplay", args: [] } : null;
  }
  for (const p of PLAYER_CANDIDATES) {
    if (await checkCommand(p.cmd)) return p;
  }
  return null;
}

const pendingFiles = new Set<string>();

async function retryUnlink(filePath: string, retries = 3, delayMs = 200): Promise<void> {
  for (let i = 0; i < retries; i++) {
    try {
      await unlink(filePath);
      return;
    } catch {
      if (i < retries - 1) await new Promise((r) => setTimeout(r, delayMs));
    }
  }
}

process.on("exit", () => {
  for (const f of pendingFiles) {
    try {
      unlinkSync(f);
    } catch {
      /* ignore */
    }
  }
});

export class AudioPlayer {
  private queue: string[] = [];
  private playing = false;
  private player: PlayerConfig | null;

  constructor(player?: PlayerConfig | null) {
    this.player = player ?? null;
  }

  play(filePath: string): void {
    if (!filePath) return;
    this.queue.push(filePath);
    this.processQueue();
  }

  private processQueue(): void {
    if (this.playing || this.queue.length === 0) return;
    this.playing = true;

    const filePath = this.queue.shift()!;
    pendingFiles.add(filePath);

    const player = this.player;
    if (!player) {
      console.error("[tts] No supported audio player found. Install ffplay, paplay, aplay (Linux) or afplay (macOS).");
      pendingFiles.delete(filePath);
      this.playing = false;
      this.processQueue();
      return;
    }

    let child: ChildProcess;

    try {
      child = spawn(player.cmd, [...player.args, filePath], {
        detached: true,
        stdio: "ignore",
        windowsHide: true,
      });
    } catch (err) {
      console.error("[tts] spawn error:", (err as Error).message);
      pendingFiles.delete(filePath);
      this.playing = false;
      this.processQueue();
      return;
    }

    child.on("error", (err) => {
      console.error(`[tts] ${player.cmd} error:`, err.message);
      pendingFiles.delete(filePath);
      this.playing = false;
      this.processQueue();
    });

    child.on("exit", () => {
      retryUnlink(filePath).finally(() => pendingFiles.delete(filePath));
      this.playing = false;
      this.processQueue();
    });
  }
}

let _defaultPlayer: AudioPlayer | undefined;

async function getDefaultPlayer(): Promise<AudioPlayer> {
  if (!_defaultPlayer) {
    _defaultPlayer = new AudioPlayer(await detectPlayer());
  }
  return _defaultPlayer;
}

export async function playAudio(filePath: string): Promise<void> {
  (await getDefaultPlayer()).play(filePath);
}

export function resetPlayerCache(): void {
  _defaultPlayer = undefined;
  _commandCache.clear();
}
