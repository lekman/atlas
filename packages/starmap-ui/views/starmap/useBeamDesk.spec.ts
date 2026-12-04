import { describe, expect, it } from "bun:test";

import { Settings, type StarMapSettings } from "@atlas/starmap";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { STORY_BEAMS, STORY_NOW } from "../stories/storyBeams";
import { BeamClearing } from "./beam-clearing";
import type { BeamFeed } from "./beams";
import { useBeamDesk } from "./useBeamDesk";

const feed: BeamFeed = {
  beams: STORY_BEAMS,
  now: STORY_NOW,
  pending: null,
  failed: null,
  complete: true,
  onSend: async () => true,
  onCopy: async () => true,
};

/** Runs the hook once, as a first render on the server does, and keeps each change it makes. */
const firstRender = (settings: StarMapSettings, given?: BeamFeed) => {
  const changes: StarMapSettings[] = [];
  let out: ReturnType<typeof useBeamDesk> | undefined;
  function Probe() {
    out = useBeamDesk(given, settings, (next) => changes.push(next));
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  return { clearing: out!, changes };
};

describe("useBeamDesk", () => {
  it("starts collapsed, with Open comms as the settings kept it", () => {
    const on = { ...Settings.defaults(), openComms: true };
    const { clearing } = firstRender(on, feed);
    expect(clearing.desk).toMatchObject({ listOpen: false, comms: true });
  });

  it("hands on the feed without the beams cleared by hand", () => {
    const depot = STORY_BEAMS.find((b) => b.key === "ask:herdr:depot")!;
    const settings = {
      ...Settings.defaults(),
      clearedBeams: [BeamClearing.id(depot)],
    };
    const { clearing } = firstRender(settings, feed);
    expect(clearing.feed?.beams.map((b) => b.key)).not.toContain(depot.key);
    expect(clearing.feed?.beams).toHaveLength(STORY_BEAMS.length - 1);
  });

  it("keeps a cleared beam by its id, and the age limit picked", () => {
    const { clearing, changes } = firstRender(Settings.defaults(), feed);
    clearing.clear("ask:atlas:q-schema");
    clearing.clear("ask:atlas:gone");
    clearing.clearAfter(null);
    const schema = STORY_BEAMS.find((b) => b.key === "ask:atlas:q-schema")!;
    expect(changes).toHaveLength(2);
    expect(changes[0]!.clearedBeams).toEqual([BeamClearing.id(schema)]);
    expect(changes[1]!.clearBeamsAfter).toBeNull();
  });

  it("picks a ship's beam only while the panel shows it", () => {
    const release = STORY_BEAMS.find((b) => b.ship === "release")!;
    const shown = firstRender(Settings.defaults(), feed).clearing;
    expect(shown.pick("release")).toBe(true);
    expect(shown.pick("no-such-ship")).toBe(false);
    const cleared = {
      ...Settings.defaults(),
      clearedBeams: [BeamClearing.id(release)],
    };
    expect(firstRender(cleared, feed).clearing.pick("release")).toBe(false);
  });

  it("has no feed and changes nothing without beams", () => {
    const { clearing, changes } = firstRender(Settings.defaults());
    clearing.clear("ask:atlas:q-schema");
    expect(clearing.feed).toBeUndefined();
    expect(changes).toEqual([]);
  });
});
