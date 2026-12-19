// biome-ignore-all lint/suspicious/noControlCharactersInRegex: baseline in architecture.json
import { describe, expect, test } from "bun:test";

import { sampleTerminalAddress, sampleTerminalScreen } from "./terminal-screen";

describe("sampleTerminalScreen", () => {
  test("is plain text, with no control characters but line breaks", () => {
    expect(
      /[\u0000-\u0009\u000b-\u001f\u007f]/.test(sampleTerminalScreen),
    ).toBe(false);
    expect(sampleTerminalScreen.split("\n").length).toBeGreaterThan(20);
  });

  test("ends at the prompt, as a waiting agent's screen does", () => {
    expect(sampleTerminalScreen).toContain("\n> \n");
    expect(sampleTerminalScreen).toContain(
      "Shall I move the depot alerts next?",
    );
  });

  test("comes from a terminal address Herdr would print", () => {
    expect(sampleTerminalAddress).toMatch(/^[a-z]+\/t\d+$/);
  });
});
