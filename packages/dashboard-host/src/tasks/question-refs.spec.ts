import { describe, expect, test } from "bun:test";

import { KeptQuestionRefs, QuestionRefs } from "./question-refs";

describe("QuestionRefs", () => {
  test("finds open questions at any date and closed ones from two weeks back to a month ahead", async () => {
    const asked: Record<string, unknown>[] = [];
    const refs = await QuestionRefs.of(
      async (args) => {
        asked.push(args);
        return args.states ? [{ id: "q2" }] : [{ id: "q1" }];
      },
      "kestrel",
      "2026-10-19",
    );
    expect([...refs]).toEqual(["db:q1", "db:q2"]);
    expect(asked).toEqual([
      { clientId: "kestrel", limit: 200, text: "A to-do for" },
      {
        clientId: "kestrel",
        limit: 200,
        text: "A to-do for",
        states: ["done", "dropped"],
        scheduledFrom: "2026-10-05",
        scheduledTo: "2026-11-18",
      },
    ]);
  });

  test("asks a full answer again in two halves, so no closed question is cut off", async () => {
    // 300 closed questions over ten days, 30 a day.
    const all = Array.from({ length: 300 }, (_, i) => ({
      id: `q${i}`,
      day: `2026-10-${String(1 + Math.floor(i / 30)).padStart(2, "0")}`,
    }));
    const found = await QuestionRefs.closed(
      async (args) =>
        all
          .filter(
            (q) =>
              q.day >= String(args.scheduledFrom) &&
              q.day <= String(args.scheduledTo),
          )
          .slice(0, 200),
      { limit: 200 },
      "2026-10-01",
      "2026-10-10",
    );
    expect(found).toHaveLength(300);
  });

  test("keeps what one day returns, even when it is full", async () => {
    const day = Array.from({ length: 200 }, (_, i) => ({ id: `q${i}` }));
    const found = await QuestionRefs.closed(
      async () => day,
      {},
      "2026-10-01",
      "2026-10-01",
    );
    expect(found).toHaveLength(200);
  });

  test("keeps a client's refs for five minutes, so the worklist and the Log search once", async () => {
    const clock = { now: 0 };
    let searches = 0;
    const kept = new KeptQuestionRefs(() => clock.now);
    const search = async () => {
      searches += 1;
      return [{ id: "q1" }];
    };
    await kept.of(search, "kestrel", "2026-10-19", "db-a");
    clock.now = 299_999;
    await kept.of(search, "kestrel", "2026-10-19", "db-a");
    expect(searches).toBe(2);
    clock.now = 300_000;
    await kept.of(search, "kestrel", "2026-10-19", "db-a");
    expect(searches).toBe(4);
  });

  test("shares a search that is running, keeps databases apart and forgets a failed search", async () => {
    let searches = 0;
    let fail = true;
    const kept = new KeptQuestionRefs(() => 0);
    const search = async () => {
      searches += 1;
      if (fail) throw new Error("the database did not answer");
      return [];
    };
    const both = [
      kept.of(search, "kestrel", "2026-10-19", "db-a"),
      kept.of(search, "kestrel", "2026-10-19", "db-a"),
    ];
    expect((await Promise.allSettled(both)).map((r) => r.status)).toEqual([
      "rejected",
      "rejected",
    ]);
    expect(searches).toBe(1);
    fail = false;
    await kept.of(search, "kestrel", "2026-10-19", "db-a");
    const afterRetry = searches;
    await kept.of(search, "kestrel", "2026-10-19", "db-b");
    expect(searches).toBeGreaterThan(afterRetry);
  });

  test("drops an old day's refs once they are past their time", async () => {
    const clock = { now: 0 };
    const kept = new KeptQuestionRefs(() => clock.now);
    let searches = 0;
    const search = async () => {
      searches += 1;
      return [];
    };
    await kept.of(search, "kestrel", "2026-10-19", "db-a");
    clock.now = 300_000;
    await kept.of(search, "kestrel", "2026-10-20", "db-a");
    clock.now = 300_001;
    const before = searches;
    await kept.of(search, "kestrel", "2026-10-20", "db-a");
    expect(searches).toBe(before);
    expect(kept.size).toBe(1);
  });
});
