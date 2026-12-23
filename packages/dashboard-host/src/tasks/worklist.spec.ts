import { describe, expect, test } from "bun:test";
import { DetailsIndex } from "./details-index";
import { DetailsPages } from "./details-pages";
import { TaskReads } from "./task-reads";
import {
  DASHBOARD,
  FakeClock,
  FakeConfiguration,
  FakeDatabase,
  FakeLog,
  MemoryFiles,
  TASKS,
} from "./tests/fakes";
import { Worklist } from "./worklist";

const at = new Date(2026, 11, 11, 15, 4, 5, 250);

const worklist = (database: FakeDatabase) => {
  const files = new MemoryFiles();
  files.texts.set("/vault/Dashboard.md", DASHBOARD);
  files.times.set("/vault/Dashboard.md", 1_765_000_000.75);
  files.texts.set("/vault/Projects/Halcyon Labs/Cut-over.md", "# Cut-over");
  files.times.set("/vault/Projects/Halcyon Labs/Cut-over.md", 1_765_100_000);
  const clock = new FakeClock(at);
  const log = new FakeLog();
  const reads = new TaskReads(database, new DetailsIndex(files, clock));
  const source = new Worklist({
    configuration: new FakeConfiguration(),
    vault: files,
    reads,
    details: new DetailsPages(files),
    clock,
    log,
  });
  return { source, log };
};

describe("Worklist", () => {
  test("merges Dashboard.md with the database's clients, which replace their groups", async () => {
    const database = new FakeDatabase(TASKS, (_tool, args) =>
      args.states || args.text
        ? { items: [] }
        : {
            items: [
              { id: "k1", title: "Depot feed", scheduledFor: "2026-12-11" },
            ],
          },
    );
    const document = await worklist(database).source.document();
    expect(document.questions).toEqual([]);
    expect(document.vault).toBe("vault");
    expect(document.syncedAt).toBe(`${at.toISOString().slice(0, 19)}+00:00`);
    expect(document.sourceModifiedAt).toBe("2025-12-06T05:46:40+00:00");
    expect(document.database).toEqual({ ok: true, clients: ["kestrel"] });
    expect(document.items.map((item) => [item.customer, item.title])).toEqual([
      ["halcyon", "Cut-over plan"],
      ["halcyon", "Send the weekly report"],
      ["larchwood", "⚪🔄 Logo pass"],
      ["other", "🟢 Quarterly review"],
      ["kestrel", "Depot feed"],
    ]);
    expect(document.items[0]).toMatchObject({
      details: "Projects/Halcyon Labs/Cut-over.md",
      detailsAt: "2025-12-07T09:33:20+00:00",
    });
    expect(document.items[1]).toMatchObject({ details: null, detailsAt: null });
    expect(Object.keys(document.items[0] ?? {}).at(-1)).toBe("detailsAt");
  });

  test("keeps the vault's part when the database fails, and logs it", async () => {
    const database = new FakeDatabase(TASKS, () => {
      throw new Error(
        "the tasks server didn't answer; is the Mac mini awake and on the tailnet?",
      );
    });
    const { source, log } = worklist(database);
    const document = await source.document();
    expect(document.items).toHaveLength(5);
    expect(document.database).toEqual({
      ok: false,
      error:
        "the tasks server didn't answer; is the Mac mini awake and on the tailnet?",
    });
    expect(log.lines).toEqual([
      "task database failed: the tasks server didn't answer; is the Mac mini awake and on the tailnet?",
    ]);
  });

  test("drops a details path that names no page", async () => {
    const { source } = worklist(new FakeDatabase(null));
    const document = await source.document();
    expect(document.database).toEqual({ ok: true, clients: [] });
    expect(
      document.items.every(
        (item) => item.details === null || item.detailsAt !== null,
      ),
    ).toBe(true);
  });

  test("names the vault by the folder that holds Dashboard.md", () => {
    expect(Worklist.folderName("/Users/someone/Vault/Dashboard.md")).toBe(
      "Vault",
    );
  });
});
