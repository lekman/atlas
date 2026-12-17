import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { BackupHealth } from "./backup-health";

const now = Date.parse("2026-12-17T12:00:00Z");
const good = {
  snapshotAt: "2026-12-17T11:17:00Z",
  offsiteAt: "2026-12-17T00:17:00Z",
  restoreTestedAt: "2026-12-11T00:17:00Z",
  failures: [],
};

function file(text: string): string {
  const path = join(
    mkdtempSync(join(tmpdir(), "atlas-backup-")),
    "status.json",
  );
  writeFileSync(path, text);
  return path;
}
const read = (status: object) =>
  BackupHealth.read(file(JSON.stringify(status)), now);

describe("backup health", () => {
  test("is off without a status file setting", () => {
    expect(BackupHealth.read(undefined)).toEqual({ enabled: false });
  });

  test("is ok when each step ran in time", () => {
    expect(read(good)).toEqual({
      ...good,
      enabled: true,
      ok: true,
      failures: 0,
    });
  });

  test("is not ok once the job stops, though its last run was good", () => {
    expect(read({ ...good, snapshotAt: "2026-12-17T08:17:00Z" })).toMatchObject(
      { ok: false, failures: 0 },
    );
  });

  test("a time ahead of the clock is not in time", () => {
    expect(read({ ...good, snapshotAt: "2026-12-17T13:00:00Z" })).toMatchObject(
      { ok: false },
    );
  });

  test("a job with no off-site copy set up is not asked for one", () => {
    const { offsiteAt: _, ...local } = good;
    expect(read({ ...local, offsite: false })).toMatchObject({ ok: true });
    expect(read({ ...local, offsite: true })).toMatchObject({ ok: false });
  });

  test("counts failures and never repeats their text", () => {
    const answer = read({ ...good, failures: ["snapshot: a reason"] });
    expect(answer).toMatchObject({ ok: false, failures: 1 });
    expect(JSON.stringify(answer)).not.toContain("a reason");
  });

  test("a missing or broken file is not ok", () => {
    const none = { enabled: true, ok: false, snapshotAt: null };
    expect(BackupHealth.read("/nowhere/status.json")).toMatchObject(none);
    expect(BackupHealth.read(file("{"))).toMatchObject(none);
  });
});
