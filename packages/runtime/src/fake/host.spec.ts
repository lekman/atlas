import { describe, expect, it } from "bun:test";

import { FakeHost } from "./host";

describe("FakeHost.create", () => {
  it("is null without options, as in the artifact", () => {
    expect(FakeHost.create(undefined, [])).toBeNull();
  });

  it("records each ref it opens and carries a copy of the mode", async () => {
    const opened: string[] = [];
    const mode = { view: "details", ref: "db:7" } as const;
    const host = FakeHost.create({ mode }, opened);
    expect(host?.mode).toEqual(mode);
    expect(host?.mode).not.toBe(mode);
    expect(await host?.openDetails("db:7")).toBeNull();
    expect(opened).toEqual(["db:7"]);
  });

  it("has no mode when none is set", () => {
    expect(FakeHost.create({}, [])).not.toHaveProperty("mode");
  });

  it("refuses with a plain error code, and still records the ref", async () => {
    const opened: string[] = [];
    const host = FakeHost.create({ refuse: "tool_error" }, opened);
    await expect(host?.openDetails("db:1")).rejects.toEqual({
      code: "tool_error",
    });
    expect(opened).toEqual(["db:1"]);
  });
});
