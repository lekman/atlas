import { describe, expect, it, spyOn } from "bun:test";
import type { Host } from "@atlas/runtime";
import type { WorkItem } from "@atlas/ui/sidebar";

import { probe, settle } from "./console/tests/probe";
import { useOverlays } from "./useOverlays";

const task: WorkItem = {
  ref: "db:1",
  title: "Move the depot alerts to the new queue",
  customer: "kestrel",
};

/** A host that records each task it is asked to open, and fails when `fails`. */
function recordingHost(fails = false): Host & { opened: string[] } {
  const opened: string[] = [];
  return {
    opened,
    mode: null,
    openDetails: async (ref) => {
      opened.push(ref);
      if (fails) throw Object.assign(new Error("refused"), { code: "host" });
    },
  };
}

describe("useOverlays", () => {
  it("has nothing open at first", () => {
    const overlays = probe(() => useOverlays(null, [task]));
    expect(overlays.openItem).toBeNull();
    expect(overlays.asking).toBeNull();
    expect(overlays.settingsOpen).toBe(false);
    expect(overlays.triage).toBeNull();
  });

  it("opens a task's details in the host's editor when there is a host", async () => {
    const host = recordingHost();
    probe(() => useOverlays(host, [task])).openDetails(task);
    await settle();
    expect(host.opened).toEqual(["db:1"]);
  });

  it("logs a host that refuses, and opens the details here", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      const host = recordingHost(true);
      probe(() => useOverlays(host, [task])).openDetails(task);
      await settle();
      expect(host.opened).toEqual(["db:1"]);
      expect(warn).toHaveBeenCalledWith(
        "details: the editor tab did not open, so the details open here",
        expect.any(String),
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("logs nothing when the host opens the tab", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      probe(() => useOverlays(recordingHost(), [task])).openDetails(task);
      await settle();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });
});
