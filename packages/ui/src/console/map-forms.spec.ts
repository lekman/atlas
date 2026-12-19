// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it, mock } from "bun:test";
import type { BeamFeed } from "@atlas/starmap-ui";
import { isValidElement } from "react";

import type { WaitingItem } from "../sidebar/waiting/model";
import { beamKey } from "./Beam";
import { HerdrAskForms } from "./herdr-ask-form";
import type { MapBeamSource } from "./map-beams";
import { MapBeamForm, type MapBeamFormProps } from "./MapBeamForm";
import { MapForms } from "./map-forms";

const prompt: WaitingItem = {
  kind: "herdr",
  id: "server/t9",
  worker: "Ops Desk",
  ask: "approve Bash: mkdir -p yard",
  herdr: { address: "server/t9", mode: "permission" },
};
const holding: WaitingItem = {
  kind: "herdr",
  id: "server/t3",
  ask: "Done: one item",
  herdr: { address: "server/t3", mode: "holding" },
};
const form = HerdrAskForms.of({
  kind: "permission",
  message: "approve Bash: mkdir -p yard",
  options: ["Yes", "No"],
})!;
const answer = mock(async () => true);
const source: MapBeamSource = {
  rows: [
    { item: prompt, client: null },
    { item: holding, client: null },
  ],
  operator: "you",
  systemName: (c) => c,
  pending: beamKey(prompt),
  failed: null,
  answer,
  copy: async () => true,
  now: new Date("2026-11-30T12:00:00Z"),
};
const feed = { beams: [] } as unknown as BeamFeed;
const formOf = (item: WaitingItem) => (item === prompt ? form : null);

describe("MapForms.feed", () => {
  it("leaves the feed as it is when no ask can have a form", () => {
    expect(MapForms.feed(feed, source, undefined)).toBe(feed);
  });

  it("draws the form of an ask that has one, and sends its answer on Beam's call to the panel", async () => {
    const sent: Array<Promise<boolean>> = [];
    const drawn = MapForms.feed(feed, source, formOf).renderForm?.(
      beamKey(prompt),
      (p) => sent.push(p),
    );
    expect(isValidElement(drawn)).toBe(true);
    if (!isValidElement<MapBeamFormProps>(drawn)) return;
    expect(drawn.type).toBe(MapBeamForm);
    expect(drawn.props).toMatchObject({ item: prompt, form, pending: true });
    drawn.props.onSend({ choice: "Yes" });
    expect(await sent[0]).toBe(true);
    expect(answer).toHaveBeenCalledWith(prompt, { choice: "Yes" });
  });

  it("draws nothing for an ask with no form, or a key no ask has", () => {
    const withForms = MapForms.feed(feed, source, formOf);
    expect(
      withForms.renderForm?.(beamKey(holding), () => undefined),
    ).toBeNull();
    expect(
      withForms.renderForm?.("ask:herdr:gone", () => undefined),
    ).toBeNull();
  });
});
