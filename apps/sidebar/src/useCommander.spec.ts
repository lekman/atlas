import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { requestId, useCommander } from "./useCommander";

describe("requestId", () => {
  it("starts with dash-", () => {
    expect(requestId()).toStartWith("dash-");
  });
});

describe("useCommander", () => {
  it("has no records and no error before the first request", () => {
    const { runtime } = fakeRuntime();
    const commander = probe(() => useCommander(runtime, undefined));
    expect(commander.records).toEqual({});
    expect(commander.error).toBeNull();
    expect(commander.latest("tasks/42")).toBeNull();
    expect(commander.open("tasks/42")).toBeNull();
  });
});
