import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { ReleaseBridge } from "./release-bridge";

/** An invented release_state.py: three repositories, one that cannot be read, and a print to stdout. */
const RELEASE_STATE = `
def release_branch():
    return "release/2026.12"

def matrix():
    print("reading the matrix")
    return [{"repo": "halcyon-helpdesk"}, {"repo": "kestrel-depot"}, {"repo": "meridian-ledger"}]

def read_repo(entry, branch, verbose):
    if entry["repo"] == "meridian-ledger":
        raise RuntimeError("gh: Not Found")
    envs = {"staging": {"deployed": "a", "head": "a"}} if entry["repo"] == "halcyon-helpdesk" else {"development": {}}
    return {"repo": entry["repo"], "release": branch, "envs": envs}

def drift(row):
    return ["main is ahead by 2", "staging on " + row["release"]]
`;

const folders: string[] = [];
const configuration = (source: string) => {
  const folder = mkdtempSync(join(tmpdir(), "release-bridge-"));
  folders.push(folder);
  writeFileSync(join(folder, "release_state.py"), source);
  return folder;
};
afterAll(() => {
  for (const folder of folders)
    rmSync(folder, { recursive: true, force: true });
});

const bridge = (folder: string) =>
  new ReleaseBridge(folder, "/usr/bin:/bin", { HOME: folder });

describe("ReleaseBridge", () => {
  test("reads every repository, an error row for one that failed, and drift only for the judged ones", async () => {
    expect(await bridge(configuration(RELEASE_STATE)).run()).toEqual({
      branch: "release/2026.12",
      rows: [
        {
          repo: "halcyon-helpdesk",
          release: "release/2026.12",
          envs: { staging: { deployed: "a", head: "a" } },
        },
        {
          repo: "kestrel-depot",
          release: "release/2026.12",
          envs: { development: {} },
        },
        {
          repo: "meridian-ledger",
          error: "gh: Not Found",
          envs: { staging: null },
        },
      ],
      drift: [["main is ahead by 2", "staging on release/2026.12"], null, null],
    });
  });

  test("rejects with the check's own error message", async () => {
    await expect(
      bridge(
        configuration(
          "def release_branch():\n    raise ValueError('no release branch')\n",
        ),
      ).run(),
    ).rejects.toThrow(/^no release branch$/);
    const empty = mkdtempSync(join(tmpdir(), "release-bridge-"));
    folders.push(empty);
    await expect(bridge(empty).run()).rejects.toThrow(
      "No module named 'release_state'",
    );
  });
});
