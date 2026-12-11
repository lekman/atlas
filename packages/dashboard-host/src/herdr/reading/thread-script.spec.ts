import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { THREAD_SCRIPT } from "./thread-script";

const SESSION = "0a1b2c3d-0000-4000-8000-000000000001";

// Ported from test_herdr.py ThreadScript: runs the transcript script against a made-up home folder.
describe("ThreadScript", () => {
  let home = "";
  let transcript = "";

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), "atlas-thread-script-"));
    const account = join(home, ".claude-second");
    mkdirSync(join(account, "sessions"), { recursive: true });
    mkdirSync(join(account, "projects", "-Users-x-Repo-kestrel"), {
      recursive: true,
    });
    writeFileSync(
      join(account, "sessions", "4242.json"),
      JSON.stringify({
        pid: 4242,
        sessionId: SESSION,
        cwd: "/Users/x/Repo/kestrel",
      }),
    );
    transcript = join(
      account,
      "projects",
      "-Users-x-Repo-kestrel",
      `${SESSION}.jsonl`,
    );
    writeFileSync(transcript, "first\nsecond\nthird\n");
  });

  afterEach(() => {
    rmSync(home, { recursive: true, force: true });
  });

  const runScript = (pid: string, after: number, most: number) =>
    Bun.spawnSync(
      ["/bin/sh", "-c", THREAD_SCRIPT, "sh", pid, String(after), String(most)],
      {
        env: { HOME: home, PATH: "/usr/bin:/bin" },
      },
    );

  /** The output split as Python's `split("\n", 4)` splits it. */
  const read = (after: number, most: number) => {
    const parts = new TextDecoder()
      .decode(runScript("4242", after, most).stdout)
      .split("\n");
    return [...parts.slice(0, 4), parts.slice(4).join("\n")];
  };

  test("reads from the cursor", () => {
    const out = read(6, 1000);
    expect(out[0]).toBe(SESSION);
    expect(out[1]).toBe(transcript);
    expect(out.slice(2, 4)).toEqual(["19", "6"]);
    expect(out[4]).toBe("second\nthird\n");
  });

  test("a cut starts one byte early", () => {
    // The last 6 bytes are "third\n"; the byte before them is the newline that ends "second".
    const out = read(0, 6);
    expect(out[3]).toBe("12");
    expect(out[4]).toBe("\nthird\n");
  });

  test("a cursor past the end starts again", () => {
    expect(read(500, 1000).slice(2)).toEqual([
      "19",
      "0",
      "first\nsecond\nthird\n",
    ]);
  });

  test("nothing new", () => {
    expect(read(19, 1000).slice(2)).toEqual(["19", "19", ""]);
  });

  test("unknown process", () => {
    const run = runScript("1", 0, 1000);
    expect(run.exitCode).toBe(3);
    expect(run.stdout.length).toBe(0);
  });
});
