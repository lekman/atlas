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
    expect(live.engine.frame(live.now, 1, false).beams).toHaveLength(2);
    expect(LiveEngine.feed(live, [message(3), message(4)], 4)).toBe(4);
    expect(live.engine.frame(live.now, 1, false).beams).toHaveLength(2);
  });
});
