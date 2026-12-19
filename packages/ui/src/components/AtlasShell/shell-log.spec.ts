// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, test } from "bun:test";
import { sampleDataset, sampleRecordedEvents } from "@atlas/fixtures";
import { worlds } from "@atlas/worlds";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ShellLog, type ShellLogState } from "./shell-log";

/** The log a shell shows with a record selected, on a phone or not. */
function log(selected: string | null, isPhone = false): ShellLogState {
  let state: ShellLogState | undefined;
  function Probe() {
    state = ShellLog.use({
      props: { dataset: sampleDataset, pastEvents: sampleRecordedEvents },
      world: worlds.astronomer,
      map: { dataset: sampleDataset, log: [] },
      selected,
      isPhone,
    });
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!state) throw new Error("the probe did not render");
  return state;
}

describe("ShellLog", () => {
  test("the log holds the events recorded before the view opened", () => {
    const state = log(null);
    expect(state.entries).toHaveLength(sampleRecordedEvents.length);
    expect(state.subject).toBeNull();
    expect(state.showingAllEvents).toBe(false);
  });

  test("with a record selected, the log narrows to it", () => {
    const agent = sampleDataset.agents[0]!;
    expect(log(agent.id).subject?.name).toBe(agent.name);
  });

  test("on a phone the log has no subject", () => {
    expect(log(sampleDataset.agents[0]!.id, true).subject).toBeNull();
  });
});
