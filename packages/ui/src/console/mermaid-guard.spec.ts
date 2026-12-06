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

  it("holds back url( anywhere, even with no web address", () => {
    expect(
      MermaidGuard.loadsOutside(
        flowchart("  style gate fill:url(https://example.invalid/a.png)"),
      ),
    ).toBe(true);
    expect(
      MermaidGuard.loadsOutside(flowchart("  style gate fill:url(#pattern)")),
    ).toBe(true);
  });

  it("holds back href with a web address, and draws one without", () => {
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  click gate href "//example.invalid/queue"'),
      ),
    ).toBe(true);
    expect(
      MermaidGuard.loadsOutside(flowchart('  click gate href "#queue"')),
    ).toBe(false);
  });

  it("draws text that only mentions a web address", () => {
    expect(
      MermaidGuard.loadsOutside(
        flowchart('  note["See https://example.invalid for the runbook"]'),
      ),
    ).toBe(false);
  });
});

describe("MermaidGuard.namesImage", () => {
  it("holds back an img key written in quotes", () => {
    expect(MermaidGuard.namesImage('a@{ "img": "/a.png" }')).toBe(true);
    expect(MermaidGuard.namesImage("a@{ 'img': '/a.png' }")).toBe(true);
  });

  it("is not fooled by a } inside a quoted value", () => {
    expect(MermaidGuard.namesImage('a@{ label: "}", img: "/a.png" }')).toBe(
      true,
    );
  });

  it("holds back an escape, which could spell img", () => {
    expect(MermaidGuard.namesImage('a@{ "\\x69mg": "/a.png" }')).toBe(true);
  });

  it("reads img only once a shape has settings", () => {
    expect(MermaidGuard.namesImage("a[img: the gate]")).toBe(false);
    expect(MermaidGuard.namesImage('a@{ label: "x" }')).toBe(false);
  });

  it("reads a long run of settings in linear time", () => {
    const started = performance.now();
    expect(MermaidGuard.namesImage("@{".repeat(10_000))).toBe(false);
    expect(MermaidGuard.namesImage("@{}".repeat(7_000))).toBe(false);
    expect(performance.now() - started).toBeLessThan(500);
  });
});
