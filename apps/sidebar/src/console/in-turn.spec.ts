import { describe, expect, it } from "bun:test";

import { InTurn } from "./in-turn";

describe("InTurn", () => {
  it("starts a call only once the one before it has settled, even when it failed", async () => {
    const turns = new InTurn();
    const log: string[] = [];
    let finishFirst: () => void = () => {};
    const first = turns.run(
      () =>
        new Promise<string>((_, reject) => {
          log.push("first starts");
          finishFirst = () => reject(new Error("gone"));
        }),
    );
    const second = turns.run(async () => {
      log.push("second starts");
      return "screen";
    });
    await Promise.resolve();
    expect(log).toEqual(["first starts"]);
    finishFirst();
    await expect(first).rejects.toThrow("gone");
    expect(await second).toBe("screen");
    expect(log).toEqual(["first starts", "second starts"]);
  });
});
