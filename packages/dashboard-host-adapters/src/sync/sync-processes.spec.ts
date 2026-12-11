import { describe, expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { BunSyncProcesses } from "./sync-processes";

describe("BunSyncProcesses", () => {
  test("runs a script in its own folder and removes the folder after", async () => {
    const processes = new BunSyncProcesses({
      PATH: "/usr/bin:/bin",
      DEPOT: "north",
    });
    const folder = await processes.makeTemporaryFolder("dashboard-sync-");
    expect(folder).toContain("dashboard-sync-");
    const out = `${folder}/jira.json`;
    const exit = await processes.run(
      [
        "/bin/sh",
        "-c",
        'printf "{\\"depot\\": \\"$DEPOT\\"}" > "$0"; echo done; echo warn >&2',
        out,
      ],
      folder,
      5,
    );
    expect(exit).toEqual({ timedOut: false, exitCode: 0, stderr: "warn\n" });
    expect(await processes.exists(out)).toBe(true);
    expect(JSON.parse(await processes.readText(out))).toEqual({
      depot: "north",
    });
    await processes.removeFolder(folder);
    expect(existsSync(folder)).toBe(false);
  });

  test("stops a script past its time", async () => {
    const processes = new BunSyncProcesses();
    const exit = await processes.run(["/bin/sleep", "5"], "/tmp", 0.1);
    expect(exit.timedOut).toBe(true);
  });
});
