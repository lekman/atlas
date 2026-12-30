import { describe, expect, it } from "bun:test";

import { BeamAsks } from "./beam-asks";
import type { BeamRow } from "./types";

const filter = {
  scope: null,
  query: "",
  operator: "Alex",
  showAnswered: false,
  systemName: (client: string) => client,
  answered: () => null,
};

const rows: BeamRow[] = [
  { item: { kind: "question", ask: "Which depot first?" }, client: null },
  {
    item: { kind: "question", ask: "Which harbour crane?", stale: true },
    client: null,
  },
];

describe("BeamAsks.visible with a stale ask", () => {
  it("leaves a stale ask off the list and counts it as hidden", () => {
    const got = BeamAsks.visible(rows, filter);
    expect(got.shown.map((r) => r.item.ask)).toEqual(["Which depot first?"]);
    expect(got.hidden).toBe(1);
  });

  it("finds a stale ask by a search", () => {
    const got = BeamAsks.visible(rows, { ...filter, query: "crane" });
    expect(got.shown.map((r) => r.item.ask)).toEqual(["Which harbour crane?"]);
  });
});
