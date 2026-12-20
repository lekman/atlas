import { describe, expect, it } from "bun:test";

import { HerdrJoin, type HerdrNamed, type HerdrPlace } from "./herdr-join";

const place = (over: Partial<HerdrPlace> = {}): HerdrPlace => ({
  address: "server/t1",
  machine: "mac-mini",
  space: "Ops  Desk",
  folder: "depot",
  tab: "1",
  ...over,
});

const agents: HerdrNamed[] = [
  { id: "ops-desk", name: "Ops Desk", host: "Mac mini" },
  { id: "yard", name: "Yard", host: "MacBook" },
];

const always = () => true;

describe("HerdrJoin", () => {
  it("joins a terminal to the agent named after its space, ignoring case and spacing", () => {
    expect(HerdrJoin.agentFor(place(), agents, always)?.id).toBe("ops-desk");
  });

  it("falls back to the tab, for an agent on any machine", () => {
    const tab = place({ space: "Shared", tab: "yard" });
    expect(HerdrJoin.agentFor(tab, agents, always)?.id).toBe("yard");
    expect(
      HerdrJoin.agentFor({ ...tab, machine: "macbook" }, agents, always)?.id,
    ).toBe("yard");
    expect(
      HerdrJoin.agentFor({ ...tab, tab: "1" }, agents, always),
    ).toBeUndefined();
  });

  it("prefers the agent on the terminal's machine, then one online", () => {
    const twins: HerdrNamed[] = [
      { id: "a", name: "Ops Desk", host: "Laptop" },
      { id: "b", name: "Ops Desk", host: "Desktop" },
      { id: "c", name: "Ops Desk", host: "Mac mini" },
    ];
    expect(HerdrJoin.agentFor(place(), twins, always)?.id).toBe("c");
    const away = place({ machine: "phone" });
    expect(HerdrJoin.agentFor(away, twins, (a) => a.id === "b")?.id).toBe("b");
    expect(HerdrJoin.agentFor(away, twins, () => false)?.id).toBe("a");
  });

  it("names a space by its folder, then its address, when Herdr gives no space", () => {
    expect(HerdrJoin.spaceName(place({ space: null }))).toBe("depot");
    expect(HerdrJoin.spaceName(place({ space: null, folder: null }))).toBe(
      "server/t1",
    );
  });
});
