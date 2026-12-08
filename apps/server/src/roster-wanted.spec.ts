import { sampleDataset } from "@atlas/fixtures";
import { beforeEach, describe, expect, test } from "bun:test";

import { openDatabase, seedDataset, type AtlasDatabase } from "./index";
import { wantedAgents } from "./roster-wanted";

describe("wantedAgents", () => {
  let database: AtlasDatabase;
  beforeEach(() => {
    database = openDatabase(":memory:");
    seedDataset(database, sampleDataset);
  });

  test("puts the commander in the home client's group", () => {
    const [lead] = wantedAgents(
      database,
      { commander: "Lead", machine: "server", agents: [] },
      {},
    );
    expect(lead?.id).toBe("lead");
    expect(lead?.group?.id).toBe("upkeep");
    expect(lead?.reach).toBe("none");
  });

  test("maps each agent's client, account and reach, and shortens its note", () => {
    const [, desk, nobody] = wantedAgents(
      database,
      {
        commander: "Lead",
        machine: "server",
        agents: [
          {
            name: "Ops Desk",
            client: "kestrel freight",
            machine: "server",
            owns: ["x".repeat(300)],
          },
          { name: "Nobody's", client: "Unknown Client", machine: "laptop" },
        ],
      },
      {
        server: { account: "claude-personal", reach: "ssh" },
        laptop: { account: "not-an-account" },
      },
    );
    expect(desk?.group?.id).toBe("partner-api");
    expect(desk?.account).toBe("claude-personal");
    expect(desk?.reach).toBe("ssh");
    expect(desk?.note).toHaveLength(200);
    expect(desk?.note.endsWith("…")).toBe(true);
    expect(nobody?.group).toBeUndefined();
    expect(nobody?.account).toBe("claude-work");
  });
});
