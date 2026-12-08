import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { record } from "./tests/commander-deps";
import { useCommanderRecords } from "./useCommanderRecords";

describe("useCommanderRecords", () => {
  it("holds no records before the first", () => {
    const { runtime } = fakeRuntime();
    const got = probe(() => useCommanderRecords(runtime));
    expect(got.records).toEqual({});
    expect(got.held()).toEqual({});
  });

  it("stores a change for other devices, and patches a held record", () => {
    const { runtime } = fakeRuntime();
    const { update, patch, held } = probe(() => useCommanderRecords(runtime));
    update(() => ({ "dash-1": record() }));
    patch("dash-1", { state: "done" }, false);
    patch("dash-9", { state: "done" }, false);
    expect(Object.keys(held())).toEqual(["dash-1"]);
    expect(held()["dash-1"]?.state).toBe("done");
  });
});
