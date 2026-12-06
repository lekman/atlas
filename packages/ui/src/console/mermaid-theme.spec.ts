import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

import { MermaidTheme } from "./mermaid-theme";

/** The console's own custom properties, read from the stylesheet that ships. */
const css = readFileSync(join(import.meta.dirname, "console.css"), "utf8");
const property = (name: string) =>
  new RegExp(`${name}:\\s*(#[0-9a-f]{6})`, "i").exec(css)?.[1] ?? "";

describe("MermaidTheme.settings", () => {
  it("is strict, and draws labels as SVG text", () => {
    const settings = MermaidTheme.settings(() => "");
    expect(settings).toMatchObject({
      startOnLoad: false,
      securityLevel: "strict",
      theme: "base",
      htmlLabels: false,
      flowchart: { htmlLabels: false },
    });
  });

  it("takes its colours from the console's custom properties", () => {
    const { themeVariables } = MermaidTheme.settings(
      (name) => ` ${property(name)} `,
    );
    expect(themeVariables.background).toBe(property("--map-ground"));
    expect(themeVariables.primaryTextColor).toBe(property("--hud-text"));
    expect(themeVariables.lineColor).toBe(property("--hud-label"));
  });

  it("follows a world that changes a property", () => {
    const { themeVariables } = MermaidTheme.settings((name) =>
      name === "--panel" ? "#123456" : "",
    );
    expect(themeVariables.mainBkg).toBe("#123456");
  });

  it("falls back to the console's colours where a property is missing or not hex", () => {
    const { themeVariables } = MermaidTheme.settings((name) =>
      name === "--hud-text" ? "rgba(1, 2, 3, 0.5)" : "",
    );
    expect(themeVariables.textColor).toBe(property("--hud-text"));
    expect(themeVariables.background).toBe(property("--map-ground"));
  });
});

describe("MermaidTheme.colour", () => {
  it("keeps short and long hex, and replaces anything else", () => {
    expect(MermaidTheme.colour("#abc", "--line")).toBe("#abc");
    expect(MermaidTheme.colour("#AABBCC", "--line")).toBe("#AABBCC");
    expect(MermaidTheme.colour("red", "--line")).toBe(property("--line"));
  });
});
