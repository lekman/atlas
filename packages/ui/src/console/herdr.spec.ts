// biome-ignore-all lint/performance/noDynamicNamespaceImportAccess: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import * as herdr from "./herdr";
import * as join from "./herdr-join";
import * as terminal from "./herdr-terminal";
import * as waits from "./herdr-waits";

describe("the Herdr module", () => {
  it("passes on everything its three parts export, and nothing else", () => {
    const parts = { ...terminal, ...waits, ...join };
    expect(Object.keys(herdr).sort()).toEqual(Object.keys(parts).sort());
    for (const [name, value] of Object.entries(parts))
      expect(herdr[name as keyof typeof herdr]).toBe(value as never);
  });
});
