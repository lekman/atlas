import { describe, expect, test } from "bun:test";
import { DETAILS_MAX, DetailsPages } from "./details-pages";
import type { VaultFiles } from "./types";

const at = new Date("2026-12-11T09:30:15.500Z");
const vault = (text: string) =>
  ({
    detailsFile: async (relative: string) =>
      relative === "Projects/Halcyon Labs.md"
        ? { path: "/vault/Projects/Halcyon Labs.md", modifiedAt: at }
        : null,
    readTextReplacing: async () => text,
    modifiedAt: async () => at,
  }) as unknown as VaultFiles;

describe("DetailsPages", () => {
  test("accepts only a relative Markdown path", () => {
    expect(DetailsPages.acceptable("Projects/a.md")).toBe(true);
    for (const path of ["/etc/a.md", "~/a.md", "a.txt", "a\0.md", 5, null])
      expect(DetailsPages.acceptable(path)).toBe(false);
  });

  test("reads a page with its title and time", async () => {
    const page = await new DetailsPages(vault("# Plan")).read({
      path: "Projects/Halcyon Labs.md",
    });
    expect(page).toEqual({
      path: "Projects/Halcyon Labs.md",
      title: "Halcyon Labs",
      md: "# Plan",
      truncated: false,
      modifiedAt: "2026-12-11T09:30:15+00:00",
    });
  });

  test("cuts a long page by code point and says so", async () => {
    const page = await new DetailsPages(
      vault("🚧".repeat(DETAILS_MAX + 1)),
    ).read({ path: "Projects/Halcyon Labs.md" });
    expect(page.truncated).toBe(true);
    expect(Array.from(page.md as string).length).toBe(DETAILS_MAX);
  });

  test("refuses a path that is no page", async () => {
    await expect(
      new DetailsPages(vault("")).read({ path: "../outside.md" }),
    ).rejects.toThrow("no details page at that path");
    await expect(new DetailsPages(vault("")).read({})).rejects.toThrow(
      "no details page at that path",
    );
  });

  test("takes the stem as pathlib does", () => {
    expect(DetailsPages.stem("/v/a.b.md")).toBe("a.b");
    expect(DetailsPages.stem("/v/.md")).toBe(".md");
  });
});
