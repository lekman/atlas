import { describe, expect, test } from "bun:test";

import { DashboardCache } from "./dashboard-cache";
import type { DashboardAnswer, DashboardHost } from "./dashboard-host";

/** A cache over a host that numbers its answers, with a clock the test moves. */
function setUp(answer = (call: number): DashboardAnswer => good(call)) {
  const clock = { now: 0 };
  const calls: string[] = [];
  const host: DashboardHost = {
    call: async (tool) => {
      calls.push(tool);
      return answer(calls.length);
    },
    close: async () => undefined,
  };
  return { clock, calls, cache: new DashboardCache(host, () => clock.now) };
}
const good = (call: number): DashboardAnswer => ({ ok: true, result: call });
const failed: DashboardAnswer = {
  ok: false,
  code: "server_unavailable",
  message: "gone",
};

describe("the dashboard cache", () => {
  test("pages that ask together share one call, until its time is up", async () => {
    const { cache, calls, clock } = setUp();
    const both = [cache.call("worklist", {}), cache.call("worklist", {})];
    expect(await Promise.all(both)).toEqual([good(1), good(1)]);
    clock.now = 9_999;
    expect(await cache.call("worklist", {})).toEqual(good(1));
    clock.now = 10_000;
    expect(await cache.call("worklist", {})).toEqual(good(2));
    expect(calls).toHaveLength(2);
  });

  test("a call slower than its answer's time is still shared, and a call that breaks is not kept", async () => {
    const calls: PromiseWithResolvers<DashboardAnswer>[] = [];
    const host: DashboardHost = {
      call: () => {
        const call = Promise.withResolvers<DashboardAnswer>();
        calls.push(call);
        return call.promise;
      },
      close: async () => undefined,
    };
    const clock = { now: 0 };
    const cache = new DashboardCache(host, () => clock.now);
    const first = cache.call("worklist", {});
    clock.now = 12_000;
    const second = cache.call("worklist", {});
    expect(calls).toHaveLength(1);
    const both = Promise.allSettled([first, second]);
    calls[0]?.reject(new Error("the host stopped"));
    expect((await both).map(({ status }) => status)).toEqual([
      "rejected",
      "rejected",
    ]);
    void cache.call("worklist", {});
    expect(calls).toHaveLength(2);
  });

  test("a write drops the copies, so the next read has the change", async () => {
    const { cache } = setUp();
    await cache.call("worklist", {});
    await cache.call("task_done", { id: "one" });
    expect(await cache.call("worklist", {})).toEqual(good(3));
  });

  test("a read that started before a write ended is not kept", async () => {
    const { cache } = setUp();
    const write = cache.call("task_done", { id: "one" });
    await cache.call("worklist", {});
    await write;
    expect(await cache.call("worklist", {})).toEqual(good(3));
  });

  test("reading a quick tool keeps the copies and is never kept itself", async () => {
    const { cache } = setUp();
    await cache.call("worklist", {});
    await cache.call("agents", {});
    expect(await cache.call("agents", {})).toEqual(good(3));
    expect(await cache.call("worklist", {})).toEqual(good(1));
  });

  test("a call with arguments always goes through", async () => {
    const { cache } = setUp();
    await cache.call("host_stats", {});
    expect(await cache.call("host_stats", { hours: 1 })).toEqual(good(2));
  });

  test("a failure is not kept", async () => {
    const { cache } = setUp((call) => (call === 1 ? failed : good(call)));
    expect(await cache.call("worklist", {})).toEqual(failed);
    expect(await cache.call("worklist", {})).toEqual(good(2));
  });
});
