import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdtempSync,
  rmSync,
  statSync,
  utimesSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  DashboardEdit,
  DashboardLines,
  type Clock,
} from "@atlas/dashboard-host";
import { DiskDashboardFiles } from "./disk-dashboard-files";

const root = mkdtempSync(join(tmpdir(), "dashboard-files-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));

const clock: Clock = {
  now: () => new Date(2026, 11, 11, 15, 4, 5),
  sleep: async () => undefined,
  monotonic: () => 0,
};

describe("DiskDashboardFiles", () => {
  const files = new DiskDashboardFiles();

  test("copies a file with its times", async () => {
    const from = join(root, "a.md");
    writeFileSync(from, "text");
    utimesSync(from, 1_700_000_000, 1_700_000_100);
    await files.copyKeepingTimes(from, join(root, "b.md"));
    expect(statSync(join(root, "b.md")).mtimeMs).toBe(1_700_000_100_000);
    expect(await files.modifiedSeconds(join(root, "b.md"))).toBe(1_700_000_100);
  });

  test("lists nothing for a folder that is not there", async () => {
    expect(await files.names(join(root, "missing"))).toEqual([]);
  });

  test("ticks an item in a Dashboard.md in a temporary vault, with a snapshot beside it", async () => {
    const vault = join(root, "Vault");
    await files.makeFolder(vault);
    const dashboard = join(vault, "Dashboard.md");
    writeFileSync(
      dashboard,
      "## Focus\n### Friday 11 December\n#### Larchwood Studio\n- [ ] Logo pass\n",
    );
    const snapshots = join(root, "snapshots");
    const edit = new DashboardEdit(files, snapshots, clock);
    const result = await edit.apply(
      dashboard,
      DashboardLines.lineRef("- [ ] Logo pass"),
      "done",
      null,
      "2026-12-11",
    );
    expect(result.snapshot).toBe(
      join(snapshots, "Dashboard-20261211-150405.md"),
    );
    expect(await files.read(dashboard)).toBe(
      "## Focus\n### Friday 11 December\n#### Larchwood Studio\n- [x] Logo pass\n",
    );
    expect(await files.names(vault)).toEqual(["Dashboard.md"]);
    expect(await files.read(result.snapshot)).toContain("- [ ] Logo pass");
  });
});
