import { describe, expect, it } from "bun:test";

import { InTurn } from "./in-turn";

describe("InTurn", () => {
  it("starts a call only once the one before it has settled, even when it failed", async () => {
    const turns = new InTurn();
    const log: string[] = [];
    let finishFirst: () => void = () => undefined;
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

  it("never starts a call whose signal was aborted while it waited its turn", async () => {
    const turns = new InTurn();
    let finishFirst: () => void = () => undefined;
    const first = turns.run(
      () => new Promise<string>((done) => (finishFirst = () => done("first"))),
    );
    await Promise.resolve();
    const stopped = new AbortController();
    let started = false;
    const second = turns.run(async () => {
      started = true;
      return "screen";
    }, stopped.signal);
    stopped.abort(new Error("stopped"));
    finishFirst();
    expect(await first).toBe("first");
    await expect(second).rejects.toThrow("stopped");
    expect(started).toBe(false);
    // The line moves on: a call after the skipped one still runs.
    expect(await turns.run(async () => "next")).toBe("next");
  });
});
