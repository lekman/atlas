// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { InTurn } from "./in-turn";
import { ScreenPace } from "./screen-pace";
import { ScreenPoll, ScreenPoller, type ScreenResult } from "./screen-poll";
import { settle } from "./tests/probe";

/**
 * Timers a test runs by hand: each set records its wait, `fire` runs the
 * last one, and the clock stands still until `advance` moves it.
 */
const handTimers = () => {
  const waits: number[] = [];
  let pending: (() => void) | null = null;
  let cleared = 0;
  let clock = 0;
  return {
    waits,
    cleared: () => cleared,
    advance: (ms: number) => {
      clock += ms;
    },
    timers: {
      now: () => clock,
      set: (run: () => void, ms: number) => {
        waits.push(ms);
        pending = run;
        return waits.length;
      },
      clear: () => {
        cleared++;
        pending = null;
      },
    },
    fire: () => {
      const run = pending;
      pending = null;
      run?.();
    },
  };
};

const screen = (text: string) => ({ address: "server/t8", text });
const failed = { code: "tool_error", message: "hc read failed." } as const;

describe("ScreenPoll", () => {
  it("shows a new screen as live, cleaned", () => {
    expect(
      ScreenPoll.next(
        { text: null, state: "waiting" },
        { ok: true, value: screen("\u001b[32m> \u001b[0m") },
      ),
    ).toEqual({ text: "> ", state: "live" });
  });

  it("keeps the last screen and says why when a read fails", () => {
    expect(
      ScreenPoll.next(
        { text: "> ", state: "live" },
        { ok: false, error: failed },
      ),
    ).toEqual({ text: "> ", state: "unreachable", reason: "hc read failed." });
  });

  it("calls an answer without a screen unreachable", () => {
    expect(
      ScreenPoll.next({ text: null, state: "waiting" }, { ok: true, value: {} })
        .state,
    ).toBe("unreachable");
  });

  it("explains a host that is not connected in the runtime's words", () => {
    expect(
      ScreenPoll.reason({ code: "server_unavailable", message: "" }),
    ).toMatch(/^The dashboard host didn't answer/);
  });
});

describe("ScreenPoller", () => {
  it("reads at once, then after each answer, backing off on failures", async () => {
    const answers: Array<() => Promise<unknown>> = [
      () => Promise.resolve(screen("a")),
      () => Promise.reject(failed),
      () => Promise.reject(failed),
      () => Promise.resolve(screen("b")),
    ];
    const seen: ScreenResult[] = [];
    const hand = handTimers();
    const poller = new ScreenPoller(
      () => answers.shift()!(),
      (r) => seen.push(r),
      hand.timers,
    );
    poller.start();
    for (let i = 0; i < 3; i++) {
      await settle();
      hand.fire();
    }
    await settle();
    expect(seen.map((r) => r.ok)).toEqual([true, false, false, true]);
    expect(hand.waits).toEqual([1500, 3000, 6000, 1500]);
    poller.stop();
  });

  it("backs off after an answer with no screen in it, as after a failure", async () => {
    const answers: Array<() => Promise<unknown>> = [
      () => Promise.resolve({}),
      () => Promise.resolve({}),
      () => Promise.resolve(screen("a")),
    ];
    const hand = handTimers();
    const poller = new ScreenPoller(
      () => answers.shift()!(),
      () => undefined,
      hand.timers,
    );
    poller.start();
    for (let i = 0; i < 2; i++) {
      await settle();
      hand.fire();
    }
    await settle();
    expect(hand.waits).toEqual([3000, 6000, 1500]);
    poller.stop();
  });

  it("reports nothing after stop, even for a read still out", async () => {
    let answer: (value: unknown) => void = () => undefined;
    const seen: ScreenResult[] = [];
    const hand = handTimers();
    const poller = new ScreenPoller(
      () => new Promise((done) => (answer = done)),
      (r) => seen.push(r),
      hand.timers,
    );
    poller.start();
    poller.stop();
    answer(screen("late"));
    await settle();
    expect(seen).toEqual([]);
    expect(hand.waits).toEqual([]);
  });

  it("reads again at once when asked, after the read that is out", async () => {
    let reads = 0;
    const hand = handTimers();
    const poller = new ScreenPoller(
      () => {
        reads++;
        return Promise.resolve(screen("x"));
      },
      () => undefined,
      hand.timers,
    );
    poller.start();
    poller.now();
    await settle();
    expect(reads).toBe(1);
    expect(hand.waits).toEqual([0]);
    hand.fire();
    await settle();
    expect(reads).toBe(2);
    poller.now();
    expect(hand.cleared()).toBe(1);
    expect(reads).toBe(3);
    poller.stop();
  });

  it("slows to the quiet pace after the lively spell, and speeds up again when asked", async () => {
    const hand = handTimers();
    const poller = new ScreenPoller(
      () => Promise.resolve(screen("x")),
      () => undefined,
      hand.timers,
    );
    poller.start();
    await settle();
    hand.advance(ScreenPace.LIVELY);
    hand.fire();
    await settle();
    expect(hand.waits).toEqual([1500, 5000]);
    poller.now();
    await settle();
    expect(hand.waits).toEqual([1500, 5000, 1500]);
    poller.stop();
  });

  it("starts no read after stop, even one already waiting its turn", async () => {
    const turns = new InTurn();
    let hostReads = 0;
    let answerFirst: (value: unknown) => void = () => undefined;
    const hostRead = () => {
      hostReads++;
      return hostReads === 1
        ? new Promise((done) => (answerFirst = done))
        : Promise.resolve(screen("x"));
    };
    const read = (signal: AbortSignal) => turns.run(hostRead, signal);
    const first = new ScreenPoller(read, () => undefined, handTimers().timers);
    first.start();
    await settle();
    expect(hostReads).toBe(1);
    first.stop();
    // A poller started again, as after Plan and back, waits for the first read.
    const seen: ScreenResult[] = [];
    const second = new ScreenPoller(
      read,
      (r) => seen.push(r),
      handTimers().timers,
    );
    second.start();
    second.stop();
    answerFirst(screen("late"));
    await settle();
    expect(hostReads).toBe(1);
    expect(seen).toEqual([]);
  });
});
