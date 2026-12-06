import { describe, expect, it } from "bun:test";

import { type MermaidLibrary, MermaidRenderer } from "./mermaid-renderer";
import { MermaidTheme } from "./mermaid-theme";

const settings = MermaidTheme.settings(() => "");

/** A stand-in for Mermaid that records its calls; text starting "bad" does not parse, "throw" fails to render. */
const library = () => {
  const calls: string[] = [];
  const mermaid: MermaidLibrary = {
    initialize: (s) => {
      calls.push(`initialize ${s.securityLevel}`);
    },
    parse: async (text) => {
      calls.push(`parse ${text}`);
      return text.startsWith("bad") ? false : {};
    },
    render: async (id, text) => {
      calls.push(`render ${id} ${text}`);
      await new Promise((done) => setTimeout(done, text.length));
      if (text.startsWith("throw")) throw new Error("no layout");
      return { svg: `<svg>${text}</svg>`, diagramType: "flowchart-v2" };
    },
  };
  let loads = 0;
  const load = async () => {
    loads++;
    return mermaid;
  };
  return { calls, load, loads: () => loads };
};

describe("MermaidRenderer.draw", () => {
  it("loads the library, sets it up strict, and draws the diagram", async () => {
    const { calls, load, loads } = library();
    expect(
      await MermaidRenderer.draw("a --> b", ":r1:", settings, load),
    ).toEqual({ svg: "<svg>a --> b</svg>", type: "flowchart-v2" });
    expect(loads()).toBe(1);
    expect(calls).toEqual([
      "initialize strict",
      "parse a --> b",
      "render mermaid-r1 a --> b",
    ]);
  });

  it("is null for text Mermaid cannot read, and never draws it", async () => {
    const { calls, load } = library();
    expect(await MermaidRenderer.draw("bad", "x", settings, load)).toBeNull();
    expect(calls.some((c) => c.startsWith("render"))).toBe(false);
  });

  it("is null when the drawing fails after the text parsed", async () => {
    const { load } = library();
    expect(await MermaidRenderer.draw("throw", "x", settings, load)).toBeNull();
  });

  it("draws one diagram at a time, in the order asked", async () => {
    const { calls, load } = library();
    await Promise.all([
      MermaidRenderer.draw("slow diagram text", "a", settings, load),
      MermaidRenderer.draw("fast", "b", settings, load),
    ]);
    expect(calls.filter((c) => !c.startsWith("parse"))).toEqual([
      "initialize strict",
      "render mermaid-a slow diagram text",
      "initialize strict",
      "render mermaid-b fast",
    ]);
  });

  it("skips a draw no view wants by its turn, without loading Mermaid", async () => {
    const { calls, load, loads } = library();
    let wanted = true;
    const first = MermaidRenderer.draw("a --> b", "a", settings, load);
    const dropped = MermaidRenderer.draw(
      "c --> d",
      "c",
      settings,
      load,
      undefined,
      () => wanted,
    );
    wanted = false;
    expect(await first).not.toBeNull();
    expect(await dropped).toBeNull();
    expect(calls.some((call) => call.includes("c --> d"))).toBe(false);
    expect(loads()).toBe(1);
  });

  it("keeps drawing after a load that failed", async () => {
    const { load } = library();
    await expect(
      MermaidRenderer.draw("a", "x", settings, () =>
        Promise.reject(new Error("offline")),
      ),
    ).rejects.toThrow("offline");
    expect(await MermaidRenderer.draw("b", "y", settings, load)).not.toBeNull();
  });
});

describe("MermaidRenderer.safeId", () => {
  it("keeps letters, digits and hyphens, after a prefix that starts with a letter", () => {
    expect(MermaidRenderer.safeId(":r12:")).toBe("mermaid-r12");
    expect(MermaidRenderer.safeId("_r_3_")).toBe("mermaid-r3");
  });
});
