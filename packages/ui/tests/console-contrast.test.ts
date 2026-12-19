// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, it } from "bun:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";

/**
 * Every console colour drawn as text meets the 4.5:1 minimum (WCAG 2.2 AA)
 * on every ground text sits on. The values are read from the stylesheet,
 * so the test cannot drift from what ships.
 */

const css = readFileSync(
  join(import.meta.dirname, "..", "src", "console", "console.css"),
  "utf8",
);

const rule = /\.atlas-console\s*\{([^}]*)\}/.exec(css);
if (!rule) throw new Error("No .atlas-console rule");
const tokens: Record<string, string> = Object.fromEntries(
  [...rule[1]!.matchAll(/(--[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [
    m[1]!,
    m[2]!.toLowerCase(),
  ]),
);

function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

function ratio(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light! + 0.05) / (dark! + 0.05);
}

const texts = [
  "--text",
  "--secondary",
  "--label",
  "--amber",
  "--blue",
  "--mint",
  "--coral",
  "--gold",
];
const grounds = ["--ground", "--panel", "--card", "--bar"];

describe("console contrast", () => {
  for (const text of texts)
    for (const ground of grounds)
      it(`${text} on ${ground} is at least 4.5:1`, () => {
        expect(ratio(tokens[text]!, tokens[ground]!)).toBeGreaterThanOrEqual(
          4.5,
        );
      });

  it("the count on the blue badge is at least 4.5:1", () => {
    expect(
      ratio(tokens["--ground"]!, tokens["--blue"]!),
    ).toBeGreaterThanOrEqual(4.5);
  });
});

/** Syntax colours for code in the chat, on the chat's ground and the console's. */
describe("chat code colours", () => {
  const code = Object.keys(tokens).filter((t) => t.startsWith("--hud-code-"));

  it("has its five colours", () => {
    expect(code).toHaveLength(5);
  });

  for (const name of code) {
    for (const ground of ["--map-ground", "--ground", "--card"])
      it(`${name} on ${ground} is at least 4.5:1`, () => {
        expect(ratio(tokens[name]!, tokens[ground]!)).toBeGreaterThanOrEqual(
          4.5,
        );
      });

    it(`${name} is too pale to read as a status`, () => {
      const n = Number.parseInt(tokens[name]!.slice(1), 16);
      const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      const saturation =
        (Math.max(...rgb) - Math.min(...rgb)) / Math.max(...rgb);
      expect(saturation).toBeLessThan(0.45);
    });
  }
});

/** The Star Map's hairline HUD: its panel is translucent, so text is checked on the panel laid over the map's ground. */
const rgba = (name: string): [number, number, number, number] => {
  const found = new RegExp(`${name}:\\s*rgba\\(([^)]*)\\)`).exec(rule[1]!);
  if (!found) throw new Error(`No ${name}`);
  const [r, g, b, a] = found[1]!.split(",").map(Number);
  return [r!, g!, b!, a!];
};
const hex = (rgb: number[]) =>
  `#${rgb.map((c) => Math.round(c).toString(16).padStart(2, "0")).join("")}`;
const over = (top: string, ground: string) => {
  const [r, g, b, a] = rgba(top);
  const n = Number.parseInt(tokens[ground]!.slice(1), 16);
  const below = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return hex([r, g, b].map((c, i) => c * a + below[i]! * (1 - a)));
};

describe("Star Map HUD contrast", () => {
  const hudGrounds: Record<string, string> = {
    "the panel over the map ground": over("--hud-panel", "--map-ground"),
    "--hud-menu": tokens["--hud-menu"]!,
    "--hud-field": tokens["--hud-field"]!,
    "--map-ground": tokens["--map-ground"]!,
  };
  for (const text of ["--hud-text", "--hud-label"])
    for (const [name, ground] of Object.entries(hudGrounds))
      it(`${text} on ${name} is at least 4.5:1`, () => {
        expect(ratio(tokens[text]!, ground)).toBeGreaterThanOrEqual(4.5);
      });

  it("ink on the filled button is at least 4.5:1", () => {
    expect(
      ratio(tokens["--hud-ink"]!, tokens["--hud-text"]!),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it("no HUD colour is strong enough to read as a status", () => {
    // The Star Map's rule (Hues.statusLike): a colour reads as a status
    // only at HSV saturation 0.45 or more.
    for (const name of ["--hud-text", "--hud-label", "--hud-stroke"]) {
      const n = Number.parseInt(tokens[name]!.slice(1), 16);
      const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
      const saturation =
        (Math.max(...rgb) - Math.min(...rgb)) / Math.max(...rgb);
      expect(saturation).toBeLessThan(0.45);
    }
  });
});

/** A diff's added and removed lines: the hue at --hud-diff-tint over the map ground, with the text and the line's mark on it. */
describe("chat diff tints", () => {
  const tint = Number(/--hud-diff-tint:\s*([\d.]+)%/.exec(rule[1]!)?.[1]) / 100;
  const channels = (name: string) => {
    const n = Number.parseInt(tokens[name]!.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  };
  const mixed = (hue: string) => {
    const ground = channels("--map-ground");
    return hex(channels(hue).map((c, i) => c * tint + ground[i]! * (1 - tint)));
  };

  it("is a light tint, so the line's text stays the chat's text", () => {
    expect(tint).toBeGreaterThan(0);
    expect(tint).toBeLessThanOrEqual(0.2);
  });

  for (const hue of ["--mint", "--coral"]) {
    it(`--hud-text on the ${hue} tint is at least 4.5:1`, () => {
      expect(ratio(tokens["--hud-text"]!, mixed(hue))).toBeGreaterThanOrEqual(
        4.5,
      );
    });
    it(`the ${hue} mark on its own tint is at least 4.5:1`, () => {
      expect(ratio(tokens[hue]!, mixed(hue))).toBeGreaterThanOrEqual(4.5);
    });
  }
});
