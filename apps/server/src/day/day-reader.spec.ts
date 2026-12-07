import { describe, expect, test } from "bun:test";
import { mkdtempSync, utimesSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { DayReaders } from "./day-reader";

const date = "2026-10-19";

/** A days folder holding the day's file, and a reader whose export prints `printed`. */
function reader(printed: unknown, withFile = true) {
  const folder = mkdtempSync(join(tmpdir(), "atlas-days-"));
  if (withFile) writeFileSync(join(folder, `${date}.json`), "{}");
  const runs: (readonly string[])[] = [];
  const read = DayReaders.create(
    { folder, exportScript: "/plugins/export.ts" },
    async (command) => {
      runs.push(command);
      return JSON.stringify(printed);
    },
  );
  return { folder, runs, read };
}

describe("DayReaders", () => {
  test("reads a day through the export, asking for that date", async () => {
    const { read, runs } = reader({ version: 1, date });
    expect(await read.read(date)).toEqual({ version: 1, date });
    expect(runs).toEqual([["/plugins/export.ts", "--date", date]]);
  });

  test("answers null for a day with no file, without running the export", async () => {
    const { read, runs } = reader({ version: 1, date }, false);
    expect(await read.read(date)).toBeNull();
    expect(runs).toEqual([]);
  });

  test("runs the export again only when the file changes", async () => {
    const { read, runs, folder } = reader({ version: 1, date });
    await read.read(date);
    await read.read(date);
    expect(runs).toHaveLength(1);
    utimesSync(
      join(folder, `${date}.json`),
      new Date(),
      new Date(Date.now() + 5000),
    );
    await read.read(date);
    expect(runs).toHaveLength(2);
  });

  test("shares one run between reads of the same day, and runs again after a failure", async () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-days-"));
    writeFileSync(join(folder, `${date}.json`), "{}");
    let runs = 0;
    let fail = true;
    const read = DayReaders.create(
      { folder, exportScript: "/plugins/export.ts" },
      async () => {
        runs += 1;
        if (fail) throw new Error("export failed");
        return JSON.stringify({ version: 1, date });
      },
    );
    const failed = await Promise.allSettled([read.read(date), read.read(date)]);
    expect(failed.map((r) => r.status)).toEqual(["rejected", "rejected"]);
    expect(runs).toBe(1);
    fail = false;
    expect(await read.read(date)).toEqual({ version: 1, date });
    expect(runs).toBe(2);
  });

  test("runs one export at a time across dates", async () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-days-"));
    for (const day of ["2026-10-19", "2026-10-20"])
      writeFileSync(join(folder, `${day}.json`), "{}");
    let busy = 0;
    let most = 0;
    const read = DayReaders.create(
      { folder, exportScript: "/plugins/export.ts" },
      async (command) => {
        busy += 1;
        most = Math.max(most, busy);
        await Bun.sleep(5);
        busy -= 1;
        return JSON.stringify({ version: 1, date: command[2] });
      },
    );
    await Promise.all([read.read("2026-10-19"), read.read("2026-10-20")]);
    expect(most).toBe(1);
  });

  test("tells a missing file from one it cannot read", () => {
    expect(DayReaders.stamp("/nonexistent/day.json")).toBeNull();
    expect(() => DayReaders.stamp("/dev/null/day.json")).toThrow();
  });

  test("throws on a day at another version of the contract", async () => {
    const { read } = reader({ version: 2, date });
    expect(read.read(date)).rejects.toThrow();
  });

  test("answers null when no export is installed", async () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-days-"));
    writeFileSync(join(folder, `${date}.json`), "{}");
    const read = DayReaders.create(
      { folder, exportScript: null },
      async () => "{}",
    );
    expect(await read.read(date)).toBeNull();
  });

  test("runs a real command with Bun and refuses a failing one", async () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-export-"));
    const script = join(folder, "export.ts");
    writeFileSync(
      script,
      `console.log(JSON.stringify({ date: process.argv[3] }));`,
    );
    expect(JSON.parse(await DayReaders.bun([script, "--date", date]))).toEqual({
      date,
    });
    const failing = join(folder, "fail.ts");
    writeFileSync(failing, "process.exit(1);");
    expect(DayReaders.bun([failing])).rejects.toThrow("code 1");
  });
});
