import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { StandardErrorLog } from "../core/standard-error-log";
import { SystemClock } from "../core/system-clock";
import { TaskToolsAdapter } from "./task-tools-adapter";

const root = realpathSync(mkdtempSync(join(tmpdir(), "task-tools-adapter-")));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("TaskToolsAdapter", () => {
  test("builds the tools on a temporary vault, never the owner's", async () => {
    const home = join(root, "home");
    const settingsFolder = join(root, "Vault", ".dashboard");
    mkdirSync(settingsFolder, { recursive: true });
    writeFileSync(
      join(root, "Vault", "Dashboard.md"),
      "## Focus\n### Friday 11 December\n#### Meridian Bank\n- [ ] Quarterly review\n",
    );
    const lines: string[] = [];
    const parts = TaskToolsAdapter.create(
      {
        configurationFolder: settingsFolder,
        codeFolder: "/code",
        home,
        searchPath: "/usr/bin:/bin",
        workingFolder: root,
        bun: process.execPath,
        jiraScript: "/code/src/jira/main.ts",
      },
      {
        clock: new SystemClock(),
        log: new StandardErrorLog((line) => lines.push(line)),
      },
    );
    expect(parts.configuration.vault).toBe(join(root, "Vault"));
    expect(await parts.database.configuration()).toBeNull();
    const document = await parts.worklist.document();
    expect(document.vault).toBe("Vault");
    expect(document.items.map((item) => item.title)).toEqual([
      "Quarterly review",
    ]);
    expect(Object.keys(parts.tools.handlers())).toContain("sync_now");
    expect(lines).toEqual([]);
  });
});
