import { describe, expect, test } from "bun:test";
import { ToolList } from "../../tools/tool-list";
import { FakePorts } from "../tests/commander-fakes";
import { AtlasReads } from "./atlas-reads";

const DATASET = {
  clients: [{ id: "kestrel" }],
  items: [
    {
      id: "open-one",
      state: "doing",
      summary: "left out",
      history: [{ on: "2026-12-01" }],
    },
    { id: "done-one", state: "done" },
  ],
};
const DAY = { version: 1, date: "2026-12-07", brief: { planned: [] } };
const STATS = {
  asOf: "2026-12-03T15:00:00.000Z",
  pilot: { level: 3, xp: 300 },
  systems: [],
};

/** A stand-in for the Atlas server: the dataset, and stats as given (an Error is thrown). */
const atlas = (stats: unknown) => {
  const fakes = new FakePorts();
  fakes.tasks.settings = {
    url: "https://tasks.example.test",
    clients: { kestrel: "k" },
  };
  fakes.atlas.reads = { "/api/dataset": DATASET, "/api/stats": stats };
  fakes.atlas.headers = { "x-atlas-sequence": "42" };
  fakes.atlas.within = () => {
    throw new Error("the map reads no day");
  };
  return fakes;
};

const description = (name: string) =>
  ToolList.all().find((tool) => tool.name === name)?.description ?? "";

describe("AtlasMapTest", () => {
  const runMap = (stats: unknown) => new AtlasReads(atlas(stats).ports()).map();

  test("adds the stats beside the dataset", async () => {
    const got = await runMap(STATS);
    expect(got.stats).toEqual(STATS);
    expect(got.sequence).toBe(42);
    const items = (got.dataset as { items: { id: string }[] }).items;
    expect(items.map((item) => item.id)).toEqual(["open-one"]);
    expect(got).not.toHaveProperty("day");
  });

  test("gives null stats when atlas cannot answer them", async () => {
    for (const failure of [
      new Error("Atlas answered HTTP 503"),
      new Error("not JSON"),
      ["a list"],
      { error: "no pilot" },
    ]) {
      const got = await runMap(failure);
      expect(got.stats).toBeNull();
      expect(got.systems).toEqual({ kestrel: "k" });
    }
  });

  test("describes the stats in the tool list", () => {
    expect(description("atlas_map")).toContain("stats");
    expect(description("atlas_map")).toContain("estimatedBefore");
  });

  test("keeps open items without their summary, with an empty history in its place", async () => {
    const got = await runMap(STATS);
    const items = (got.dataset as { items: unknown[] }).items;
    expect(items).toEqual([{ id: "open-one", state: "doing", history: [] }]);
    expect(Object.keys(items[0] as object)).toEqual(["id", "state", "history"]);
  });

  test("gives no sequence when Atlas sends none, and refuses a dataset without items", async () => {
    const fakes = atlas(STATS);
    fakes.atlas.headers = { "x-atlas-sequence": "4a" };
    expect((await new AtlasReads(fakes.ports()).map()).sequence).toBeNull();
    fakes.atlas.reads["/api/dataset"] = { items: {} };
    await expect(new AtlasReads(fakes.ports()).map()).rejects.toThrow(
      "Atlas's dataset had no items",
    );
  });
});

describe("AtlasDayTest", () => {
  const runDay = (answer: unknown) => {
    const fakes = atlas(STATS);
    fakes.atlas.within = (path, seconds) => {
      expect(path).toBe("/api/day");
      expect(seconds).toBe(AtlasReads.DAY_DEADLINE_SECONDS);
      if (answer instanceof Error) throw answer;
      return answer;
    };
    return new AtlasReads(fakes.ports()).day();
  };

  test("gives today from the day report", async () => {
    const got = await runDay({ date: "2026-12-07", day: DAY });
    expect(got.day).toEqual(DAY);
    expect(got.systems).toEqual({ kestrel: "k" });
  });

  test("gives null when there is no day", async () => {
    for (const answer of [
      null,
      { date: "2026-12-07", day: null },
      ["a list"],
      { day: { no: "date" } },
    ])
      expect((await runDay(answer)).day).toBeNull();
  });

  test("fails when atlas cannot answer", async () => {
    await expect(
      runDay(new Error("Atlas didn't answer in time")),
    ).rejects.toThrow("Atlas didn't answer in time");
  });

  test("is in the tool list", () => {
    expect(description("atlas_day")).toContain("without money");
  });
});

describe("agents and an agent's feed", () => {
  test("maps each agent's client and tasks, and stamps the time", async () => {
    const fakes = atlas(STATS);
    fakes.tasks.settings = {
      url: "https://tasks.example.test",
      clients: { "halcyon-labs": "halcyon" },
    };
    fakes.atlas.reads["/api/agents"] = {
      agents: [
        { id: "scout", clientId: "halcyon-labs", workingOn: ["t-1", 7] },
        { id: "porter", clientId: "unknown" },
      ],
    };
    const got = await new AtlasReads(fakes.ports()).agents();
    expect(got.agents).toEqual([
      {
        id: "scout",
        clientId: "halcyon-labs",
        workingOn: ["t-1", 7],
        customer: "halcyon",
        refs: ["db:t-1"],
      },
      { id: "porter", clientId: "unknown", customer: "other", refs: [] },
    ]);
    expect(got.fetchedAt).toBe("2026-12-11T09:30:00+00:00");
  });

  test("refuses an agent id that is not Atlas's, and reads the feed of one that is", async () => {
    const fakes = atlas(STATS);
    fakes.atlas.reads["/api/agents/scout-2/feed"] = { items: [] };
    const reads = new AtlasReads(fakes.ports());
    await expect(reads.agentFeed({ agentId: "Scout" })).rejects.toThrow(
      "agentId must be an Atlas agent id",
    );
    expect(await reads.agentFeed({ agentId: "scout-2" })).toEqual({
      items: [],
      fetchedAt: "2026-12-11T09:30:00+00:00",
    });
  });
});
