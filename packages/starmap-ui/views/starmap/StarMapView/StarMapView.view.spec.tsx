import { describe, expect, it } from "bun:test";

import { sampleDataset } from "@atlas/fixtures";
import { Settings } from "@atlas/starmap";
import { renderToString } from "react-dom/server";

import { StarMapView } from "./StarMapView.view";

const palette = {
  running: "#5dffa0",
  watching: "#59c8ff",
  waiting: "#ffb340",
  blocked: "#ff4f64",
  error: "#ff4f64",
  idle: "#7d8aa3",
} as const;

describe("StarMapView", () => {
  it("is a picture with a name a screen reader reads", () => {
    const html = renderToString(
      <StarMapView
        dataset={sampleDataset}
        palette={palette}
        settings={Settings.defaults()}
      />,
    );
    expect(html).toContain('role="img"');
    expect(html).toContain('aria-label="Star map of agents and their work"');
  });
});
