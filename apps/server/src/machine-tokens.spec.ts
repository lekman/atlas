import { afterAll, beforeAll, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

let folder = "";
beforeAll(async () => {
  folder = await mkdtemp(join(tmpdir(), "atlas-tokens-"));
});
afterAll(() => rm(folder, { recursive: true }));

async function run(...parts: string[]) {
  const child = Bun.spawn(
    [process.execPath, join(import.meta.dir, "machine-tokens.ts"), ...parts],
    {
      env: { ...process.env, ATLAS_DATABASE: join(folder, "atlas.db") },
      stdout: "pipe",
      stderr: "ignore",
    },
  );
  return (await new Response(child.stdout).text()).trim();
}

test("issues, lists and revokes a token for a machine on the local network", async () => {
  const issue = ["issue", "desk", "--node", "local:10.0.0.9"];
  expect(await run(...issue, "--clients", "kestrel")).toStartWith("atlas_");
  expect(await run("list")).toStartWith("desk\tlocal:10.0.0.9\tkestrel\t");
  expect(await run("revoke", "desk")).toBe("revoked desk");
  expect(await run("list")).toContain("revoked");
});
