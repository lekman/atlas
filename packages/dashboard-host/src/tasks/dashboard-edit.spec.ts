import { describe, expect, test } from "bun:test";
import { DashboardEdit } from "./dashboard-edit";
import { DashboardLines } from "./dashboard-lines";
import { DASHBOARD, FakeClock, MemoryFiles } from "./tests/fakes";
import cases from "./tests/edit-cases.json" with { type: "json" };

const DASHBOARD_PATH = "/vault/Dashboard.md";
const SNAPSHOTS = "/home/.claude/dashboard-snapshots";
// Friday 11 December 2026, 15:04:05 on this machine's clock.
const now = new Date(2026, 11, 11, 15, 4, 5);

const editing = (text: string) => {
  const files = new MemoryFiles();
  files.texts.set(DASHBOARD_PATH, text);
  files.times.set(DASHBOARD_PATH, now.getTime() / 1000 - 60);
  return {
    files,
    edit: new DashboardEdit(files, SNAPSHOTS, new FakeClock(now)),
  };
};

describe("DashboardEdit", () => {
  // Each case's expected file or error is what dashboard_edit.apply gave for the same file.
  for (const [index, entry] of cases.entries()) {
    const {
      line,
      action,
      expect: expected,
    } = entry as {
      line: number;
      action: string;
      to?: string;
      text?: string;
      expect: { text?: string; error?: string };
    };
    test(`case ${index}: ${action} ${entry.to ?? ""} as the Python did`, async () => {
      const text = (entry as { text?: string }).text ?? DASHBOARD;
      const { files, edit } = editing(text);
      const ref = DashboardLines.lineRef(
        DashboardLines.content(text.split("\n")[line] ?? ""),
      );
      const applying = edit.apply(
        DASHBOARD_PATH,
        ref,
        action,
        entry.to ?? null,
        "2026-12-11",
      );
      if (expected.error)
        await expect(applying).rejects.toThrow(expected.error);
      else {
        expect(await applying).toEqual({
          ok: true,
          snapshot: `${SNAPSHOTS}/Dashboard-20261211-150405.md`,
        });
        expect(files.texts.get(DASHBOARD_PATH)).toBe(expected.text as string);
        expect(
          files.texts.get(`${SNAPSHOTS}/Dashboard-20261211-150405.md`),
        ).toBe(text);
        expect(files.texts.has("/vault/.Dashboard.md.dashboard-edit")).toBe(
          false,
        );
      }
    });
  }

  test("refuses while an iCloud conflict copy is there", async () => {
    const { files, edit } = editing(DASHBOARD);
    files.texts.set("/vault/Dashboard 2.md", "conflict");
    const ref = DashboardLines.lineRef(
      "- [ ] 🟡 Route review 📅 10:00 – 10:30",
    );
    await expect(
      edit.apply(DASHBOARD_PATH, ref, "done", null, "2026-12-11"),
    ).rejects.toThrow(
      "an iCloud conflict copy of Dashboard.md exists; resolve it in Obsidian first",
    );
    expect(files.texts.get(DASHBOARD_PATH)).toBe(DASHBOARD);
  });

  test("prunes snapshots older than 14 days", async () => {
    const { files, edit } = editing(DASHBOARD);
    const old = `${SNAPSHOTS}/Dashboard-20261120-090000.md`;
    const recent = `${SNAPSHOTS}/Dashboard-20261201-090000.md`;
    files.texts
      .set(old, "old")
      .set(recent, "recent")
      .set(`${SNAPSHOTS}/notes.md`, "kept");
    files.times
      .set(old, now.getTime() / 1000 - 15 * 86400)
      .set(recent, now.getTime() / 1000 - 10 * 86400);
    files.times.set(`${SNAPSHOTS}/notes.md`, 0);
    await edit.guard(DASHBOARD_PATH);
    expect(files.texts.has(old)).toBe(false);
    expect(files.texts.has(recent)).toBe(true);
    expect(files.texts.has(`${SNAPSHOTS}/notes.md`)).toBe(true);
  });

  test("says so when the edit did not stick", async () => {
    const { files, edit } = editing(DASHBOARD);
    files.replace = async (from) => {
      files.texts.delete(from);
    };
    const ref = DashboardLines.lineRef(
      "- [ ] 🟡 Route review 📅 10:00 – 10:30",
    );
    await expect(
      edit.apply(DASHBOARD_PATH, ref, "done", null, "2026-12-11"),
    ).rejects.toThrow(
      `the edit did not stick (another writer?); snapshot at ${SNAPSHOTS}/Dashboard-20261211-150405.md`,
    );
  });

  test("stamps the snapshot in local time", () => {
    expect(DashboardEdit.stamp(new Date(2027, 0, 2, 3, 4, 5))).toBe(
      "20270102-030405",
    );
  });
});
