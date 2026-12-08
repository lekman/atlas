import { describe, expect, it } from "bun:test";

import { fakeRuntime, probe } from "./console/tests/probe";
import { stubCommander } from "./console/tests/stubs";
import { usePlanning } from "./usePlanning";

describe("usePlanning", () => {
  it("starts idle, with nothing said", () => {
    const { runtime } = fakeRuntime();
    const planning = probe(() =>
      usePlanning(runtime, stubCommander(), [], () => undefined),
    );
    expect(planning.busy).toBe(false);
    expect(planning.note).toBeNull();
    expect(planning.triageNote).toBeNull();
    expect(planning.assessNote).toBeNull();
  });

  it("asks nothing for an empty move or grading", async () => {
    const { runtime, fake } = fakeRuntime();
    const planning = probe(() =>
      usePlanning(runtime, stubCommander(), [], () => undefined),
    );
    await planning.moveMany([], "tomorrow");
    await planning.grade([]);
    expect(fake.calls).toEqual([]);
  });
});
