import { describe, expect, test } from "bun:test";
import { CommanderTools } from "./commander-tools";
import { FakePorts } from "./tests/commander-fakes";

const PACK = {
  date: "2026-03-10",
  profitUnit: "£",
  tiles: [{ k: "Bank", v: "£10,000" }],
};

const NAMES = [
  "release_status",
  "task_prs",
  "commander_send",
  "commander_plan",
  "commander_requests",
  "commander_answer",
  "commander_triage",
  "commander_intention",
  "waiting_on_you",
  "host_stats",
  "host_network",
  "agents",
  "atlas_map",
  "atlas_day",
  "pull_request",
  "agent_feed",
  "agent_message",
  "atlas_events",
  "admin_pack",
];

describe("CommanderTools", () => {
  test("handles each of its tools", () => {
    const handlers = new CommanderTools(new FakePorts().ports()).handlers();
    expect(Object.keys(handlers).sort()).toEqual([...NAMES].sort());
  });

  test("the tool answers with the pack and logs no money", async () => {
    const fakes = new FakePorts();
    fakes.clock.at = new Date(2026, 2, 10, 12);
    fakes.dayConfiguration = JSON.stringify({
      adminPack: "/p/{date} pack.json",
    });
    fakes.files["/p/2026-03-10 pack.json"] = JSON.stringify(PACK);
    const answer = await new CommanderTools(fakes.ports())
      .handlers()
      .admin_pack?.({});
    expect(answer?.isError).toBe(false);
    expect(answer?.structuredContent).toHaveProperty("pack");
    expect(answer?.content[0]?.text).toBe('{"found": "a pack"}');
    expect(answer?.content[0]?.text).not.toContain("£");
    expect(fakes.log.lines).toEqual([]);
  });

  test("a failure logs its kind and no detail", async () => {
    const fakes = new FakePorts();
    fakes.dayConfiguration = JSON.stringify({
      adminPack: "/p/{date} pack.json",
    });
    const failure = new RangeError("£9,999 at /secret/path");
    fakes.files["/p/2026-12-11 pack.json"] = failure;
    fakes.files["/p/2026-12-11 pack.md"] = failure;
    const ports = fakes.ports();
    ports.finance.read = async () => {
      throw failure;
    };
    ports.finance.configuration = async () => {
      throw failure;
    };
    const answer = await new CommanderTools(ports).handlers().admin_pack?.({});
    expect(answer?.isError).toBe(true);
    expect(JSON.stringify(answer)).not.toContain("£");
    expect(answer?.content[0]?.text).toBe("the finance pack couldn't be read");
    expect(fakes.log.lines).toEqual([["admin_pack", "failed:", "RangeError"]]);
  });

  test("answers no pack when there is none", async () => {
    const answer = await new CommanderTools(new FakePorts().ports())
      .handlers()
      .admin_pack?.({});
    expect(answer?.content[0]?.text).toBe('{"found": "no pack"}');
  });

  test("a release check that fails says so in its own words", async () => {
    const fakes = new FakePorts();
    fakes.release = () => {
      throw new Error("No module named 'release_state'");
    };
    const answer = await new CommanderTools(fakes.ports())
      .handlers()
      .release_status?.({});
    expect(answer).toEqual({
      content: [
        {
          type: "text",
          text: "Release check failed: No module named 'release_state'",
        },
      ],
      isError: true,
    });
    expect(fakes.log.lines).toEqual([
      ["release_status failed:", "No module named 'release_state'"],
    ]);
  });

  test("answers the release report as JSON", async () => {
    const answer = await new CommanderTools(new FakePorts().ports())
      .handlers()
      .release_status?.({});
    expect(answer?.structuredContent).toEqual({
      branch: "release/1",
      checkedAt: "2026-12-11T09:30:00+00:00",
      total: 0,
      synced: 0,
      drifted: [],
    });
    expect(answer?.content[0]?.text).toBe(
      '{"branch": "release/1", "checkedAt": "2026-12-11T09:30:00+00:00", "total": 0, "synced": 0, "drifted": []}',
    );
  });

  test("counts the events in atlas_events' text", async () => {
    const fakes = new FakePorts();
    fakes.atlas.reads["/api/events?after=3"] = [
      { sequence: 4, event: { type: "external" } },
    ];
    const answer = await new CommanderTools(fakes.ports())
      .handlers()
      .atlas_events?.({ after: 3 });
    expect(answer?.content[0]?.text).toBe('{"events": 1, "last": 4}');
  });

  test("a failing tool logs its name and answers with the message", async () => {
    const fakes = new FakePorts();
    const answer = await new CommanderTools(fakes.ports())
      .handlers()
      .commander_send?.({ action: "nap" });
    expect(answer).toEqual({
      content: [{ type: "text", text: "action must be status or execute" }],
      isError: true,
    });
    expect(fakes.log.lines).toEqual([
      ["commander_send", "failed:", "action must be status or execute"],
    ]);
  });
});
