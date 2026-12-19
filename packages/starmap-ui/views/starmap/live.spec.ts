// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { Settings } from "@atlas/starmap";

import { LiveEngine } from "./live";

const inputs = { settings: Settings.defaults(), designs: {}, companies: [] };

describe("LiveEngine", () => {
  it("keeps the engine for a status change, and starts a new one for new companies or designs", () => {
    const first = LiveEngine.next(null, sampleDataset, inputs);
    expect(first.rebuilt).toBe(true);
    const idle = {
      ...sampleDataset,
      agents: sampleDataset.agents.map((a) => ({
        ...a,
        status: "idle" as const,
      })),
    };
    const same = LiveEngine.next(first.live, idle, inputs);
    expect(same.rebuilt).toBe(false);
    expect(same.live.engine).toBe(first.live.engine);
    const company = sampleDataset.clients[0]!.id;
    expect(
      LiveEngine.next(same.live, idle, { ...inputs, companies: [company] })
        .rebuilt,
    ).toBe(true);
    const ownDesign = {
      ...inputs,
      settings: { ...inputs.settings, designs: { Billing: "ice" as const } },
    };
    expect(LiveEngine.next(same.live, idle, ownDesign).rebuilt).toBe(true);
  });

  it("flies the app's carriers and the reader's own as the carrier, and starts again when the list changes", () => {
    const plain = LiveEngine.next(null, sampleDataset, inputs);
    expect(plain.live.engine.fleet.ships.get("invoices")?.kind).toBe("agent");
    const fromApp = LiveEngine.next(plain.live, sampleDataset, {
      ...inputs,
      carriers: ["invoices"],
    });
    expect(fromApp.rebuilt).toBe(true);
    const ships = fromApp.live.engine.fleet.ships;
    expect(ships.get("invoices")?.kind).toBe("commander");
    const own = {
      ...inputs,
      settings: { ...inputs.settings, carrierAgents: ["release"] },
    };
    const fromReader = LiveEngine.next(null, sampleDataset, own).live.engine;
    expect(fromReader.fleet.ships.get("release")?.kind).toBe("commander");
  });

  it("keeps the engine when tasks and work change, and starts again when an agent goes", () => {
    const first = LiveEngine.next(null, sampleDataset, inputs);
    const [done, ...rest] = sampleDataset.items;
    const moved = {
      ...sampleDataset,
      items: rest,
      agents: sampleDataset.agents.map((a) =>
        a.id === "portal" ? { ...a, workingOn: ["weekend-drill"] } : a,
      ),
    };
    const same = LiveEngine.next(first.live, moved, inputs);
    expect(same.rebuilt).toBe(false);
    expect(same.live.engine).toBe(first.live.engine);
    expect(same.live.engine.galaxy.tasks.map((t) => t.id)).not.toContain(
      done!.id,
    );
    const fewer = { ...moved, agents: moved.agents.slice(1) };
    expect(LiveEngine.next(same.live, fewer, inputs).rebuilt).toBe(true);
  });

  it("feeds each event to the engine once, oldest first, and waits for the engine", () => {
    const [a, b] = sampleDataset.agents;
    const message = (sequence: number) => ({
      sequence,
      event: {
        type: "agent-message" as const,
        from: a!.id,
        to: b!.id,
        text: "Ready",
      },
    });
    expect(LiveEngine.feed(null, [message(3)], 2)).toBe(2);
    const live = LiveEngine.next(null, sampleDataset, inputs).live;
    expect(LiveEngine.feed(live, [message(3), message(4)], 2)).toBe(4);
    // Two messages between the same two ships draw one beam.
    expect(live.engine.frame(live.now, 1, false).beams).toHaveLength(1);
    expect(LiveEngine.feed(live, [message(3), message(4)], 4)).toBe(4);
    expect(live.engine.frame(live.now, 1, false).beams).toHaveLength(1);
  });

  it("draws one label for each body, and none without its body, across readings that change in place and that start again", () => {
    // An agent that shares its id with a client, as a main session may.
    const shared = {
      ...sampleDataset,
      agents: sampleDataset.agents.map((a) =>
        a.id === "portal" ? { ...a, id: "halcyon" } : a,
      ),
    };
    const [first, ...rest] = shared.items;
    const readings = [
      shared,
      { ...shared, items: rest },
      {
        ...shared,
        agents: shared.agents.map((a) =>
          a.id === "halcyon" ? { ...a, workingOn: ["weekend-drill"] } : a,
        ),
      },
      { ...shared, agents: shared.agents.slice(1) },
      { ...shared, items: [first!, ...rest] },
    ];
    let live = null as ReturnType<typeof LiveEngine.next>["live"] | null;
    let rebuilt = 0;
    for (const dataset of readings) {
      const next = LiveEngine.next(live, dataset, inputs);
      rebuilt += next.rebuilt ? 1 : 0;
      live = next.live;
      for (let i = 0; i < 4; i++) {
        live.now += 1;
        const frame = live.engine.frame(live.now, 1, false);
        const keys = frame.labels.map((l) => `${l.kind}:${l.id}`);
        expect(new Set(keys).size).toBe(keys.length);
        const bodies = new Set([
          ...live.engine.galaxy.systems.map((s) => `system:${s.id}`),
          ...frame.planets.map((p) => `planet:${p.id}`),
          ...frame.tasks.map((t) => `task:${t.id}`),
          ...frame.ships.map((s) => `ship:${s.id}`),
        ]);
        expect(keys.filter((k) => !bodies.has(k))).toEqual([]);
        expect(
          keys.filter((k) => k.startsWith("system:")).length,
        ).toBeLessThanOrEqual(live.engine.galaxy.systems.length);
      }
    }
    expect(rebuilt).toBeGreaterThan(1);
  });
});
