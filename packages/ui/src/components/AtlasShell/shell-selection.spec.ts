import { describe, expect, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";
import { createElement, useRef } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { ShellSelection, type ShellSelectionState } from "./shell-selection";
import type { AtlasShellProps } from "./types";

/** The selection a shell with these props starts with. */
function selection(props: Partial<AtlasShellProps> = {}): ShellSelectionState {
  let state: ShellSelectionState | undefined;
  function Probe() {
    const shell = useRef<HTMLDivElement>(null);
    state = ShellSelection.use({ dataset: sampleDataset, ...props }, shell);
    return null;
  }
  renderToStaticMarkup(createElement(Probe));
  if (!state) throw new Error("the probe did not render");
  return state;
}

describe("ShellSelection", () => {
  test("starts compact with nothing selected", () => {
    const state = selection();
    expect(state.mode).toBe("compact");
    expect(state.selected).toBeNull();
    expect(state.detailsOpen).toBe(false);
    expect(state.zoom).toBeNull();
    expect(state.saved).toEqual({});
  });

  test("an initial selection is selected and flown to, with its details shut", () => {
    const state = selection({
      initialSelection: "day-rate",
      initialMode: "full",
    });
    expect(state.mode).toBe("full");
    expect(state.selected).toBe("day-rate");
    expect(state.focus).toBe("day-rate");
    expect(state.detailsOpen).toBe(false);
  });

  test("an initial client asks the full view to zoom in to it", () => {
    expect(selection({ initialClient: "ashgrove" }).zoom).toEqual({
      clientId: "ashgrove",
      request: 0,
    });
  });
});
