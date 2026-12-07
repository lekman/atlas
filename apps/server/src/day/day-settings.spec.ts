import { describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DaySettingsReader } from "./day-settings";

/** A plugins folder with the commander versions given, each with or without a day export. */
function plugins(versions: Record<string, boolean>) {
  const home = mkdtempSync(join(tmpdir(), "atlas-day-"));
  for (const [version, day] of Object.entries(versions)) {
    const scripts = join(
      home,
      ".claude/plugins/cache/toolkit/commander",
      version,
      "scripts",
    );
    mkdirSync(join(scripts, "day"), { recursive: true });
    if (day) writeFileSync(join(scripts, "day", "export.ts"), "");
  }
  return home;
}

describe("DaySettingsReader", () => {
  test("finds the newest installed export by version, not by name", () => {
    const home = plugins({ "0.9.0": true, "0.24.1": true, "0.25.0": false });
    const settings = DaySettingsReader.read({}, home);
    expect(settings.exportScript).toBe(
      join(
        home,
        ".claude/plugins/cache/toolkit/commander/0.24.1/scripts/day/export.ts",
      ),
    );
    expect(settings.folder).toBe(join(home, ".claude/commander/days"));
  });

  test("has no export when no commander with one is installed", () => {
    expect(DaySettingsReader.read({}, plugins({})).exportScript).toBeNull();
  });

  test("takes both paths from the environment", () => {
    const settings = DaySettingsReader.read(
      { ATLAS_DAY_EXPORT: "/opt/export.ts", ATLAS_DAY_FOLDER: "/opt/days" },
      plugins({}),
    );
    expect(settings).toEqual({
      exportScript: "/opt/export.ts",
      folder: "/opt/days",
    });
  });

  test("orders versions by their numbers", () => {
    expect(DaySettingsReader.compare("0.10.0", "0.9.9")).toBeGreaterThan(0);
    expect(DaySettingsReader.compare("1.0", "1.0.0")).toBe(0);
  });
});
