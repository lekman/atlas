// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";

import { FencedPictures } from "./fenced-pictures";

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 40"><title>Depot &amp; yard queues</title><rect width="120" height="40"/></svg>';

describe("FencedPictures.kind", () => {
  it("draws a mermaid block as a diagram", () => {
    expect(FencedPictures.kind("mermaid", "flowchart LR\n  a --> b")).toBe(
      "mermaid",
    );
  });

  it("draws an svg block, and an xml block that starts with <svg, as an image", () => {
    expect(FencedPictures.kind("svg", svg)).toBe("svg");
    expect(FencedPictures.kind("xml", `  ${svg}`)).toBe("svg");
    expect(
      FencedPictures.kind(
        "xml",
        `<?xml version="1.0"?>\n<!-- drawn by hand -->\n<!DOCTYPE svg>\n${svg}`,
      ),
    ).toBe("svg");
  });

  it("leaves other blocks as code", () => {
    expect(FencedPictures.kind("xml", "<queue name='depot-new'/>")).toBeNull();
    expect(FencedPictures.kind("svg", "not an image")).toBeNull();
    expect(FencedPictures.kind("ts", svg)).toBeNull();
    expect(FencedPictures.kind(null, svg)).toBeNull();
    expect(FencedPictures.kind("mermaid", "  \n")).toBeNull();
  });

  it("leaves a block past its cap as code", () => {
    const big = `<svg>${" ".repeat(FencedPictures.MAX_SVG_CHARS)}</svg>`;
    expect(FencedPictures.kind("svg", big)).toBeNull();
    const long = `flowchart LR\n${"a --> b\n".repeat(3000)}`;
    expect(FencedPictures.kind("mermaid", long)).toBeNull();
  });

  it("leaves an SVG with a lone surrogate as code, and draws one with a whole pair", () => {
    expect(
      FencedPictures.kind("svg", `<svg><text>\ud800</text></svg>`),
    ).toBeNull();
    expect(FencedPictures.kind("svg", "<svg><text>🚚</text></svg>")).toBe(
      "svg",
    );
  });

  it("reads a long run of unclosed comments in linear time", () => {
    const started = performance.now();
    expect(FencedPictures.kind("xml", "<!--".repeat(40_000))).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });
});

describe("FencedPictures.dataUrl", () => {
  it("encodes every character, so a # or a quote cannot end the URL", () => {
    const url = FencedPictures.dataUrl('<svg><text fill="#fff">ö</text></svg>');
    expect(url).toStartWith("data:image/svg+xml;charset=utf-8,");
    expect(url).not.toContain("#");
    expect(url).not.toContain('"');
    expect(decodeURIComponent(url.split(",")[1]!)).toContain("ö");
  });

  it("never throws: a lone surrogate becomes the replacement character", () => {
    const url = FencedPictures.dataUrl("<svg><text>\udc00</text></svg>");
    expect(decodeURIComponent(url.split(",")[1]!)).toContain("�");
  });
});

describe("FencedPictures.title", () => {
  it("reads the first title, with its entities decoded", () => {
    expect(FencedPictures.title(svg)).toBe("Depot & yard queues");
    expect(
      FencedPictures.title("<svg><title>A&#x2192;B &#66;</title></svg>"),
    ).toBe("A→B B");
  });

  it("is null without a title, or with an empty one", () => {
    expect(FencedPictures.title("<svg/>")).toBeNull();
    expect(FencedPictures.title("<svg><title> </title></svg>")).toBeNull();
  });

  it("is null when the first title never closes, and reads many unclosed tags in linear time", () => {
    expect(FencedPictures.title("<svg><title>A<title>B</title></svg>")).toBe(
      "A<title>B",
    );
    expect(FencedPictures.title("<svg><title")).toBeNull();
    const started = performance.now();
    expect(FencedPictures.title(`<svg>${"<title".repeat(30_000)}`)).toBeNull();
    expect(FencedPictures.size(`${"<svg".repeat(30_000)}`)).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("keeps a reference that names no character as written", () => {
    expect(FencedPictures.title("<svg><title>&#9999999;</title></svg>")).toBe(
      "&#9999999;",
    );
  });
});

describe("FencedPictures.size", () => {
  it("reads the viewBox first", () => {
    expect(FencedPictures.size(svg)).toEqual({ width: 120, height: 40 });
  });

  it("reads width and height in plain numbers or px", () => {
    expect(
      FencedPictures.size("<svg width=\"300px\" height='90'></svg>"),
    ).toEqual({ width: 300, height: 90 });
  });

  it("reads a width padded with spaces, and a malformed one in linear time", () => {
    expect(
      FencedPictures.size('<svg width=" 300px " height="90 "></svg>'),
    ).toEqual({ width: 300, height: 90 });
    const started = performance.now();
    const width = `1${" ".repeat(190_000)}x`;
    expect(
      FencedPictures.size(`<svg width="${width}" height="2"></svg>`),
    ).toBeNull();
    expect(performance.now() - started).toBeLessThan(500);
  });

  it("is null for a size in other units, or none", () => {
    expect(
      FencedPictures.size('<svg width="100%" height="2em"></svg>'),
    ).toBeNull();
    expect(FencedPictures.size("<svg></svg>")).toBeNull();
    expect(FencedPictures.size('<svg viewBox="0 0 0 10"></svg>')).toBeNull();
  });
});
