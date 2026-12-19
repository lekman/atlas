// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";

import type { HerdrTerminal } from "./herdr";
import { MapHerdr } from "./map-herdr";

const agent = sampleDataset.agents[0]!;
const terminal = (
  status: string,
  over: Partial<HerdrTerminal> = {},
): HerdrTerminal => ({
  address: "server/t1",
  machine: "server",
  terminal: "t1",
  agent: "claude-code",
  folder: null,
  cwd: null,
  state: "live",
  status,
  where: null,
  space: agent.name,
  tab: null,
  turn: 3,
  ...over,
});
const statusOf = (terminals: HerdrTerminal[]) =>
  MapHerdr.overlay(sampleDataset, terminals).agents.find(
    (a) => a.id === agent.id,
  )!.status;

describe("MapHerdr", () => {
  it("lets Herdr's status win for an agent with a live terminal of its name", () => {
    expect(statusOf([terminal("working")])).toBe("running");
    expect(statusOf([terminal("blocked")])).toBe("waiting");
    expect(statusOf([terminal("idle")])).toBe("idle");
  });

  it("waits on you when a finished turn ends with a question for you", () => {
    const asks = terminal("done", {
      lastSaid: {
        at: "2026-10-19T09:00:00Z",
        text: "Done.\n\n**To do**\n1. Approve the plan.",
      },
    });
    expect(statusOf([asks])).toBe("waiting");
  });

  it("keeps Atlas's status without a live terminal, and hands back the same dataset when nothing changed", () => {
    expect(MapHerdr.overlay(sampleDataset, [])).toBe(sampleDataset);
    expect(statusOf([terminal("working", { state: "exited" })])).toBe(
      agent.status,
    );
    expect(statusOf([terminal("working", { space: "Someone else" })])).toBe(
      agent.status,
    );
  });
});
