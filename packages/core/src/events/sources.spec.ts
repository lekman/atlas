import { describe, expect, it } from "bun:test";

import {
  ExternalSource,
  externalSourceNames,
  externalSources,
  SignalKind,
} from "./sources";

describe("event sources and kinds", () => {
  it("names every source for the log", () => {
    for (const source of externalSources)
      expect(externalSourceNames[source].length).toBeGreaterThan(0);
    expect(externalSourceNames.atlas).toBe("Atlas");
  });

  it("knows a backup as a signal's subject, and refuses an unknown source", () => {
    expect(SignalKind.safeParse("backup").success).toBe(true);
    expect(SignalKind.safeParse("weather").success).toBe(false);
    expect(ExternalSource.safeParse("fax").success).toBe(false);
  });
});
