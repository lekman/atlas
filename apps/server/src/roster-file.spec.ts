import { describe, expect, test } from "bun:test";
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

  test("is null when the file is not a roster", () => {
    expect(readRoster(fileWith('{"agents": 3}'))).toBeNull();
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
