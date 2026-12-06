import { describe, expect, it } from "bun:test";

import { MermaidGuard } from "./mermaid-guard";

const flowchart = (...lines: string[]) =>
  ["flowchart TD", "  gate[Gate sensor] --> queue[depot-new]", ...lines].join(
    "\n",
  );

describe("MermaidGuard.loadsOutside", () => {
  it("draws a diagram that points nowhere outside the page", () => {
    expect(MermaidGuard.loadsOutside(flowchart())).toBe(false);
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  desk@{ shape: rounded, label: "Depot desk" }'),
      ),
    ).toBe(false);
  });

  it("holds back a shape that names an image", () => {
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  desk@{ img: "https://example.invalid/a.png", w: 60 }'),
      ),
    ).toBe(true);
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  desk@{ label: "Desk",\n    IMG : "/a.png" }'),
      ),
    ).toBe(true);
  });

  it("holds back an <img tag, in a label or anywhere", () => {
    expect(
      MermaidGuard.loadsOutside(flowchart('  desk["<IMG src=a.png> Desk"]')),
    ).toBe(true);
  });

  it("holds back url( or href with a web address", () => {
    expect(
      MermaidGuard.loadsOutside(
        flowchart("  style gate fill:url(https://example.invalid/a.png)"),
      ),
    ).toBe(true);
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  click gate href "//example.invalid/queue"'),
      ),
    ).toBe(true);
  });

  it("draws url( or href with no web address, and a web address alone", () => {
    expect(
      MermaidGuard.loadsOutside(flowchart('  click gate href "#queue"')),
    ).toBe(false);
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  note["See https://example.invalid for the runbook"]'),
      ),
    ).toBe(false);
  });
});

describe("MermaidGuard.namesImage", () => {
  it("reads only inside @{ … }, and an unclosed block to the end", () => {
    expect(MermaidGuard.namesImage('a@{ label: "x" } img: y')).toBe(false);
    expect(MermaidGuard.namesImage('a@{ label: "x", img: "y"')).toBe(true);
  });

  it("reads a long run of unclosed blocks in linear time", () => {
    const started = performance.now();
    expect(MermaidGuard.namesImage("@{".repeat(10_000))).toBe(false);
    expect(MermaidGuard.namesImage("@{}".repeat(7_000))).toBe(false);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
