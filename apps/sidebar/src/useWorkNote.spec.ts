import { afterEach, describe, expect, it } from "bun:test";

import { probe } from "./console/tests/probe";
import { useWorkNote } from "./useWorkNote";

const copied: string[] = [];

/** A clipboard on the global `navigator` that records each text it is given. */
function withClipboard(): void {
  Object.defineProperty(globalThis.navigator, "clipboard", {
    configurable: true,
    value: { writeText: async (text: string) => void copied.push(text) },
  });
}

afterEach(() => {
  copied.length = 0;
  delete (globalThis.navigator as { clipboard?: unknown }).clipboard;
});

describe("useWorkNote", () => {
  it("says nothing before a copy", () => {
    expect(probe(() => useWorkNote()).workNote).toBeNull();
  });

  it("copies a line and resolves to true", async () => {
    withClipboard();
    const note = probe(() => useWorkNote());
    expect(await note.copyLine("KF-12")).toBe(true);
    expect(copied).toEqual(["KF-12"]);
  });

  it("copies a task's reference with its title and key", async () => {
    withClipboard();
    const note = probe(() => useWorkNote());
    await note.copyReference({
      ref: "db:1",
      title: "Move the depot alerts to the new queue",
      customer: "kestrel",
      key: "KF-12",
    });
    expect(copied).toEqual([
      'Regarding task "Move the depot alerts to the new queue", KF-12: ',
    ]);
  });
});
