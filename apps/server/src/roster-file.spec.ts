import { describe, expect, spyOn, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { hostName, readMachines, readRoster, rosterId } from "./roster-file";

const fileWith = (text: string) => {
  const path = join(mkdtempSync(join(tmpdir(), "roster-file-")), "file.json");
  writeFileSync(path, text);
  return path;
};

describe("hostName", () => {
  test("uses the mapped name, else the machine's own, else unknown", () => {
    const machines = { server: { host: "Mac mini" } };
    expect(hostName(machines, "server")).toBe("Mac mini");
    expect(hostName(machines, "macbook")).toBe("macbook");
    expect(hostName(machines, undefined)).toBe("unknown");
  });
});

describe("readMachines", () => {
  test("reads the machines file", () => {
    const path = fileWith('{"server": {"host": "Mac mini", "reach": "ssh"}}');
    expect(readMachines(path)).toEqual({
      server: { host: "Mac mini", reach: "ssh" },
    });
  });

  test("is empty without a path, or when the file is not an object", () => {
    expect(readMachines(undefined)).toEqual({});
    expect(readMachines(fileWith("[1, 2]"))).toEqual({});
  });

  test("logs a file that is not JSON, and reads it as none", () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    const path = fileWith("{ not json");
    expect(readMachines(path)).toEqual({});
    expect(warn).toHaveBeenCalledTimes(1);
    expect(String(warn.mock.calls[0]?.[0])).toContain(path);
    expect(warn.mock.calls[0]?.[1]).toBeInstanceOf(SyntaxError);
    warn.mockRestore();
  });
});

describe("readRoster", () => {
  test("reads the roster and leaves out agents without a name or client", () => {
    const path = fileWith(
      JSON.stringify({
        commander: "Lead",
        machine: "server",
        agents: [{ name: "Ops Desk", client: "Kestrel Freight" }, { name: 3 }],
      }),
    );
    expect(readRoster(path)).toEqual({
      commander: "Lead",
      machine: "server",
      agents: [{ name: "Ops Desk", client: "Kestrel Freight" }],
    });
  });

  test("keeps an agent whose owns or note is of the wrong type, without them", () => {
    const path = fileWith(
      JSON.stringify({
        commander: "Lead",
        machine: "server",
        agents: [
          { name: "A", client: "C", owns: "the ops desk", note: 3 },
          { name: "B", client: "C", owns: [1, "x"], note: "y" },
          { name: "D", client: "C", owns: null, note: null },
        ],
      }),
    );
    expect(readRoster(path)?.agents).toEqual([
      { name: "A", client: "C" },
      { name: "B", client: "C", owns: ["x"], note: "y" },
      { name: "D", client: "C" },
    ]);
  });

  test("is null when the file is not a roster", () => {
    expect(readRoster(fileWith('{"agents": 3}'))).toBeNull();
    expect(readRoster(fileWith("null"))).toBeNull();
  });

  test("throws when the file is not JSON, with the parse error as cause", () => {
    const read = () => readRoster(fileWith("{ not json"));
    expect(read).toThrow("the roster is not valid JSON");
    try {
      read();
    } catch (error) {
      expect((error as Error).cause).toBeInstanceOf(SyntaxError);
    }
  });
});

describe("rosterId", () => {
  test("ids follow the seed's slugs", () => {
    expect(rosterId("Ops Portal")).toBe("ops-portal");
    expect(rosterId("DevSecOps")).toBe("devsecops");
    expect(rosterId("AI Productivity")).toBe("ai-productivity");
    expect(rosterId("--Ops  Portal!!")).toBe("ops-portal");
    // A long run of other characters stays quick: it collapses to one "-" first.
    expect(rosterId(`a${"-".repeat(50_000)}b`)).toBe("a-b");
  });
});
