import { describe, expect, it } from "bun:test";

import { LongPoll } from "./long-poll";

describe("LongPoll", () => {
  it("asks again after 5 seconds when Claude refused the call for the page's limit", () => {
    expect(LongPoll.pause({ code: "rate_limited" })).toBe(5000);
  });

  it("waits a minute for a host that lacks the tool or cannot be reached", () => {
    expect(LongPoll.pause({ code: "server_unavailable" })).toBe(60000);
    expect(LongPoll.pause(new Error("not an answer"))).toBe(60000);
    expect(LongPoll.pause(null)).toBe(60000);
  });
});
