import { afterAll, describe, expect, it } from "bun:test";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

import { GitRepository } from "./repository";

const root = mkdtempSync(join(tmpdir(), "atlas-repository-"));
afterAll(() => rmSync(root, { recursive: true, force: true }));
const env = Object.fromEntries(
  Object.entries(process.env).filter(([k]) => !k.startsWith("GIT_")),
);
const git = (...args: string[]) =>
  Bun.spawnSync(["git", ...args], { cwd: root, env });
const write = (path: string, text: string) => {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
};

describe("GitRepository", () => {
  it("reads workspaces, settings and what the branch changed", () => {
    git("init", "-q", "-b", "main");
    git("config", "user.email", "test@example.com");
    git("config", "user.name", "Test");
    git("config", "commit.gpgsign", "false");
    write(
      "packages/a/package.json",
      JSON.stringify({
        name: "@atlas/a",
        architecture: { role: "domain" },
        dependencies: { zod: "4" },
      }),
    );
    write("packages/a/src/old.ts", "");
    write("architecture.json", JSON.stringify({ adopted: ["packages/a/**"] }));
    git("add", "-A");
    git("commit", "-q", "-m", "start");
    git("update-ref", "refs/remotes/origin/main", "HEAD");
    write("packages/a/src/new.ts", "");
    write("packages/a/src/old.ts", "changed");

    const repository = GitRepository.load(root, { changed: true });
    expect(repository.workspaces).toEqual([
      {
        folder: "packages/a",
        name: "@atlas/a",
        role: "domain",
        dependencies: ["zod"],
        devDependencies: [],
      },
    ]);
    expect(repository.settings.adopted).toEqual(["packages/a/**"]);
    expect([...(repository.changed ?? [])].sort()).toEqual([
      "packages/a/src/new.ts",
      "packages/a/src/old.ts",
    ]);
    expect(repository.read("packages/a/src/old.ts")).toBe("changed");
    expect(GitRepository.load(root, { changed: false }).changed).toBeNull();
  });
});
