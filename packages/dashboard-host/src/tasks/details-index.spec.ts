import { describe, expect, test } from "bun:test";
import type { Clock } from "../core/types";
import { DetailsIndex } from "./details-index";
import type { VaultFiles } from "./types";
import { Fast } from "../core/tests/fast";

const clockAt = (seconds: { now: number }): Clock => ({
  now: () => new Date(seconds.now * 1000),
  sleep: async () => undefined,
  monotonic: () => seconds.now,
});

const vaultOf = (files: string[], walks: { count: number }) =>
  ({
    files: async (enters: (name: string) => boolean) => {
      walks.count++;
      expect(enters(".obsidian")).toBe(false);
      expect(enters("_templates")).toBe(false);
      expect(enters("Projects")).toBe(true);
      return files;
    },
  }) as unknown as VaultFiles;

describe("DetailsIndex", () => {
  test("slugs a page name", () => {
    expect(DetailsIndex.slug("Halcyon Labs — Cut-over Plan!")).toBe(
      "halcyon-labs-cut-over-plan",
    );
  });

  test("prefers a page outside Archive, and the first of two outside it", () => {
    const index = DetailsIndex.build([
      "Archive/Cut-over plan.md",
      "Projects/Cut-over Plan.md",
      "Other/cut-over plan.md",
      "Projects/notes.txt",
    ]);
    expect(index.get("cut-over-plan")).toBe("Projects/Cut-over Plan.md");
    expect(index.has("notes-txt")).toBe(false);
  });

  test("builds again after five minutes, or after one for an unknown id", async () => {
    const time = { now: 1_000_000 };
    const walks = { count: 0 };
    const index = new DetailsIndex(
      vaultOf(["Projects/Kestrel Freight route.md"], walks),
      clockAt(time),
    );
    expect(await index.path("kestrel-freight-route")).toBe(
      "Projects/Kestrel Freight route.md",
    );
    expect(await index.path("missing")).toBeNull();
    expect(walks.count).toBe(1);
    time.now += 61;
    expect(await index.path("kestrel-freight-route")).toBe(
      "Projects/Kestrel Freight route.md",
    );
    expect(walks.count).toBe(1);
    expect(await index.path("missing")).toBeNull();
    expect(walks.count).toBe(2);
    time.now += 301;
    await index.path("kestrel-freight-route");
    expect(walks.count).toBe(3);
  });

  test("answers null for an id that is no text", async () => {
    const walks = { count: 0 };
    const index = new DetailsIndex(vaultOf([], walks), clockAt({ now: 0 }));
    expect(await index.path(null)).toBeNull();
    expect(await index.path("")).toBeNull();
    expect(walks.count).toBe(0);
  });
});

describe("DetailsIndex on a long name", () => {
  test("slugs a long run of hyphens in one pass", () => {
    const name = `${Fast.repeat("-")}Cut-over`;
    expect(Fast.run(() => DetailsIndex.slug(name))).toBe("cut-over");
    expect(Fast.run(() => DetailsIndex.slug(`${Fast.repeat("- ")}x`))).toBe(
      "x",
    );
  });
});
