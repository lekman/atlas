// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import type { AgentRecord } from "@atlas/ui/console";

import { Orchestrators } from "./orchestrators";

const agent = (name: string, customer: string): AgentRecord => ({
  id: name.toLowerCase(),
  name,
  clientId: null,
  customer,
  host: "Mac mini",
  status: "idle",
  note: "",
});

const clients = [
  { key: "halcyon", name: "Halcyon Labs", slot: 1, orchestrator: " Admin " },
  { key: "kestrel", name: "Kestrel Freight", slot: 2 },
];

describe("Orchestrators.mark", () => {
  it("marks the named agent, and not the one named after the client", () => {
    const marked = Orchestrators.mark(
      [agent("Halcyon", "halcyon"), agent("admin", "halcyon")],
      clients,
    );
    expect(marked.map((a) => a.orchestrator)).toEqual([false, true]);
  });

  it("leaves agents of a client without a named orchestrator unmarked", () => {
    const [kestrel] = Orchestrators.mark(
      [agent("Kestrel", "kestrel")],
      clients,
    );
    expect(kestrel?.orchestrator).toBeUndefined();
  });

  it("changes nothing when no client names one", () => {
    const list = [agent("Halcyon", "halcyon")];
    expect(Orchestrators.mark(list, [clients[1]!])).toEqual(list);
  });
});
