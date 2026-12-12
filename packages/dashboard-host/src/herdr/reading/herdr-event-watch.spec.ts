import { beforeEach, describe, expect, test } from "bun:test";
import type { Clock, Hc, Log } from "../../core/types";
import { HerdrEventWatch } from "./herdr-event-watch";

const snapshot = (state: string) =>
  JSON.stringify({ terminals: [{ address: "t1", status: { state } }] });

// Not in the Python tests: `changes`, `_follow` and `_ensure_following` with a fake `hc` and clock.
describe("HerdrEventWatch", () => {
  let installed = true;
  let follows: string[][] = [];
  let emit: (text: string) => void = () => undefined;
  let stop: () => void = () => undefined;
  let sleeps: number[] = [];
  let wake: () => void = () => undefined;
  let logged: unknown[][] = [];
  let failure: Error | null = null;

  const watch = () => {
    const hc: Hc = {
      text: async () => "",
      bytes: async () => new Uint8Array(),
      withInput: async () => ({ exitCode: 0, stdout: new Uint8Array() }),
      installed: () => installed,
      follow: (args, line) => {
        follows.push([...args]);
        if (failure) return Promise.reject(failure);
        emit = line;
        const stopped = Promise.withResolvers<void>();
        stop = stopped.resolve;
        return stopped.promise;
      },
    };
    const clock: Clock = {
      now: () => new Date("2026-12-11T21:03:04Z"),
      sleep: (seconds) => {
        sleeps.push(seconds);
        const slept = Promise.withResolvers<void>();
        wake = slept.resolve;
        return slept.promise;
      },
      monotonic: () => 0,
    };
    const log: Log = { write: (...parts) => logged.push(parts) };
    return new HerdrEventWatch(hc, clock, log);
  };

  beforeEach(() => {
    installed = true;
    follows = [];
    sleeps = [];
    logged = [];
    failure = null;
  });

  test("without hc it follows nothing and answers at once", async () => {
    installed = false;
    expect(await watch().changes({ wait: 10 })).toEqual({
      seq: 0,
      changedAt: null,
      following: false,
    });
    expect(follows).toEqual([]);
    expect(sleeps).toEqual([]);
  });

  test("the first call starts following hc events once", async () => {
    const events = watch();
    expect(await events.changes({})).toEqual({
      seq: 0,
      changedAt: null,
      following: true,
    });
    await events.changes({ wait: 0 });
    expect(follows).toEqual([["events", "--json"]]);
  });

  test("a change counts once, and lines that change nothing the console shows do not count", async () => {
    const events = watch();
    await events.changes({});
    emit(snapshot("idle"));
    emit(snapshot("idle"));
    emit("not json");
    emit(JSON.stringify({ method: "hello" }));
    expect(await events.changes({})).toEqual({
      seq: 1,
      changedAt: "2026-12-11T21:03:04+00:00",
      following: true,
    });
    emit(snapshot("working"));
    expect((await events.changes({})).seq).toBe(2);
  });

  test("a wait ends at the next change", async () => {
    const events = watch();
    await events.changes({});
    const waiting = events.changes({ since: 0, wait: 10 });
    emit(snapshot("blocked"));
    expect((await waiting).seq).toBe(1);
    expect(sleeps).toEqual([10]);
  });

  test("a wait ends when its time is up, capped at 25 seconds", async () => {
    const events = watch();
    const waiting = events.changes({ since: 0, wait: 100 });
    await Promise.resolve();
    wake();
    expect(await waiting).toEqual({ seq: 0, changedAt: null, following: true });
    expect(sleeps).toEqual([25]);
  });

  test("a seq that differs from since answers at once, and a wait that is not a number does not wait", async () => {
    const events = watch();
    expect((await events.changes({ since: 5, wait: 10 })).seq).toBe(0);
    expect((await events.changes({ wait: "10" })).seq).toBe(0);
    expect((await events.changes({ wait: -3 })).seq).toBe(0);
    expect(sleeps).toEqual([]);
    const waiting = events.changes({ since: 0, wait: true });
    await Promise.resolve();
    wake();
    await waiting;
    expect(sleeps).toEqual([1]);
  });

  test("hc events starts again 5 seconds after it stops", async () => {
    const events = watch();
    await events.changes({});
    stop();
    await Bun.sleep(0);
    expect(sleeps).toEqual([5]);
    wake();
    await Bun.sleep(0);
    expect(follows).toEqual([
      ["events", "--json"],
      ["events", "--json"],
    ]);
    await events.changes({});
    expect(follows.length).toBe(2);
    expect(logged).toEqual([]);
  });

  test("a follower that fails is logged, and the next call starts it again", async () => {
    failure = new Error("pipe closed");
    const events = watch();
    await events.changes({});
    await Bun.sleep(0);
    expect(logged).toEqual([["herdr events stopped:", "pipe closed"]]);
    failure = null;
    await events.changes({});
    expect(follows.length).toBe(2);
  });
});
