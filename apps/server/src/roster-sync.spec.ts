// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { beforeEach, describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import {
  type AtlasDatabase,
  createApi,
  openDatabase,
  readDataset,
  seedDataset,
} from "./index";
import type { Roster, RosterMachines } from "./roster-file";
import { syncRoster } from "./roster-sync";

const roster: Roster = {
  commander: "Lead",
  machine: "server",
  agents: [
    {
      name: "Ops Desk",
      client: "Kestrel Freight",
      machine: "server",
      owns: ["the ops desk"],
    },
    { name: "Field Laptop", client: "Halcyon Labs", machine: "macbook" },
    { name: "Nobody's", client: "Unknown Client", machine: "server" },
  ],
};

const machines: RosterMachines = {
  server: { host: "Mac mini", account: "claude-work", reach: "ssh" },
  macbook: { host: "MacBook", reach: "local" },
};

describe("syncRoster", () => {
  let database: AtlasDatabase;
  beforeEach(() => {
    database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
  });

  const agent = (id: string) =>
    readDataset(database).agents.find((a) => a.id === id);

  test("adds the roster agents Atlas lacks, in their client's group", () => {
    const result = syncRoster(database, roster, machines, "raw-host.local");
    expect(result.added).toEqual(["lead", "ops-desk", "field-laptop"]);
    expect(result.skipped).toEqual(["Nobody's"]);
    const desk = agent("ops-desk");
    expect(desk?.groupId).toBe("partner-api");
    expect(desk?.host).toBe("Mac mini");
    expect(desk?.reach).toBe("ssh");
    expect(desk?.note).toBe("the ops desk");
    expect(desk?.status).toBe("idle");
    expect(agent("field-laptop")?.host).toBe("MacBook");
    expect(agent("lead")?.groupId).toBe("upkeep");
  });

  test("updates an agent's mapping but never its status or work", () => {
    syncRoster(database, roster, machines, "raw-host.local");
    database.$client.run(
      "UPDATE agents SET status = 'running', working_on = '[\"x\"]', host = 'Old' WHERE id = 'ops-desk'",
    );
    const result = syncRoster(database, roster, machines, "raw-host.local");
    expect(result.added).toEqual([]);
    expect(result.updated).toEqual(["ops-desk"]);
    const desk = agent("ops-desk");
    expect(desk?.host).toBe("Mac mini");
    expect(desk?.status).toBe("running");
    expect(desk?.workingOn).toEqual(["x"]);
  });

  test("leaves a known agent's note to the session reader", () => {
    syncRoster(database, roster, machines, "raw-host.local");
    database.$client.run(
      "UPDATE agents SET note = 'Session busy' WHERE id = 'ops-desk'",
    );
    const result = syncRoster(database, roster, machines, "raw-host.local");
    expect(result.updated).toEqual([]);
    expect(agent("ops-desk")?.note).toBe("Session busy");
  });

  test("changes nothing on a second read of the same roster", () => {
    syncRoster(database, roster, machines, "raw-host.local");
    const again = syncRoster(database, roster, machines, "raw-host.local");
    expect([again.added, again.updated, again.rehosted]).toEqual([[], [], 0]);
  });

  test("gives agents on this machine's raw host name the roster's name for it", () => {
    syncRoster(database, roster, machines, "raw-host.local");
    database.$client.run(
      "UPDATE agents SET host = 'raw-host.local' WHERE id = 'field-laptop'",
    );
    // A docked agent is not in the roster, so only the rehost touches it.
    const docked = readDataset(database).agents.find(
      (a) => !["lead", "ops-desk", "field-laptop"].includes(a.id),
    )!;
    database.$client.run(
      `UPDATE agents SET host = 'raw-host.local' WHERE id = '${docked.id}'`,
    );
    const result = syncRoster(database, roster, machines, "raw-host.local");
    expect(result.rehosted).toBeGreaterThanOrEqual(1);
    expect(agent(docked.id)?.host).toBe("Mac mini");
  });

  test("keeps the first of two agents with the same id, and applies the rest", () => {
    const result = syncRoster(
      database,
      {
        ...roster,
        agents: [
          ...roster.agents,
          { name: "ops desk", client: "Halcyon Labs", machine: "macbook" },
        ],
      },
      machines,
      "raw-host.local",
    );
    expect(result.added).toEqual(["lead", "ops-desk", "field-laptop"]);
    expect(result.duplicates).toEqual(["ops desk"]);
    expect(agent("ops-desk")?.host).toBe("Mac mini");
  });

  test("a roster agent on the raw host name takes its own machine's name", () => {
    syncRoster(database, roster, machines, "raw-host.local");
    database.$client.run(
      "UPDATE agents SET host = 'raw-host.local' WHERE id = 'field-laptop'",
    );
    const result = syncRoster(database, roster, machines, "raw-host.local");
    expect(result.updated).toEqual(["field-laptop"]);
    expect(agent("field-laptop")?.host).toBe("MacBook");
  });

  test("without a machines file, a host is the machine's own name", () => {
    syncRoster(database, roster, {}, "raw-host.local");
    expect(agent("ops-desk")?.host).toBe("server");
    expect(agent("ops-desk")?.reach).toBe("none");
  });
});

describe("GET /api/agents", () => {
  test("lists every agent with its client, and leaves out launched vessels", async () => {
    const database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
    syncRoster(database, roster, machines, "raw-host.local");
    const api = createApi({ database, version: "0.0.0-test" });
    const response = await api.handle(
      new Request("http://atlas.test/api/agents"),
      "127.0.0.1",
    );
    api.close();
    const body = (await response!.json()) as {
      agents: Array<{ id: string; clientId: string | null; host: string }>;
    };
    const desk = body.agents.find((a) => a.id === "ops-desk");
    expect(desk?.clientId).toBe("kestrel");
    expect(desk?.host).toBe("Mac mini");
    const vessels = readDataset(database).agents.filter((a) => a.parentId);
    for (const vessel of vessels)
      expect(body.agents.some((a) => a.id === vessel.id)).toBe(false);
  });
});
