import { describe, expect, it } from "bun:test";

import type { SidebarConfig } from "../config";

import { fakeRuntime, probe } from "./tests/probe";
import { useConsoleCore } from "./useConsoleCore";

const config: SidebarConfig = {
  clients: [{ key: "kestrel", name: "Kestrel Freight", slot: 1 }],
  trackers: [
    {
      client: "kestrel",
      source: "Monday",
      logo: "monday",
      monday: {
        boardId: 1,
        personColumn: "people",
        personId: "person-1",
        columns: { status: "status" },
        keyPrefix: "KF",
      },
    },
  ],
};

describe("useConsoleCore", () => {
  it("gives the day keys of a fixed time, and the clients' names", () => {
    const { runtime } = fakeRuntime();
    const core = probe(() =>
      useConsoleCore(runtime, config, new Date(2026, 9, 19, 23, 30)),
    );
    expect(core.today).toBe("2026-10-19");
    expect(core.tomorrow).toBe("2026-10-20");
    expect(core.systemName("kestrel")).toBe("Kestrel Freight");
    expect(core.systemName("unknown")).toBe("unknown");
    expect(core.mondayPrefix).toBe("KF");
    expect(core.items).toEqual([]);
  });
});
