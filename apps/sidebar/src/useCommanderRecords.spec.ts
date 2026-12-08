import { describe, expect, it, spyOn } from "bun:test";
import { Runtime } from "@atlas/runtime";

import { fakeRuntime, probe, settle } from "./console/tests/probe";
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

  it("logs a copy that was not stored, and keeps the change on this device", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const { update, held } = probe(() =>
        useCommanderRecords(new Runtime(null)),
      );
      update(() => ({ "dash-1": record() }));
      await settle();
      expect(Object.keys(held())).toEqual(["dash-1"]);
      expect(warn).toHaveBeenCalledWith(
        "commander: board/commander was not stored",
        "not_granted",
      );
    } finally {
      warn.mockRestore();
    }
  });
});
