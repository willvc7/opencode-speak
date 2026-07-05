import { describe, it, expect } from "vitest";
import { DEFAULT_CONFIG } from "../src/config.js";

describe("DEFAULT_CONFIG", () => {
  it("should have a voice", () => {
    expect(DEFAULT_CONFIG.voice).toBe("zh-TW-HsiaoChenNeural");
  });

  it("should have rate, volume, and pitch defaults", () => {
    expect(DEFAULT_CONFIG.rate).toBe("+0%");
    expect(DEFAULT_CONFIG.volume).toBe("+0%");
    expect(DEFAULT_CONFIG.pitch).toBe("+0Hz");
  });
});
