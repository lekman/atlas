/**
 * Puts the fake `claude` (see fake-claude.ts) first on PATH for the specs
 * in src/, which call the command's functions in this process.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const FAKE = join(import.meta.dir, "fake-claude.ts");

/** Writes a `claude` script under `root` that runs the fake, puts it on PATH, and gives a function that puts PATH back. */
export function fakeClaudeOnPath(root: string): () => void {
  const bin = join(root, "bin");
  mkdirSync(bin, { recursive: true });
  writeFileSync(
    join(bin, "claude"),
    `#!/bin/sh\nexec "${process.execPath}" "${FAKE}" "$@"\n`,
    { mode: 0o755 },
  );
  const before = process.env.PATH;
  process.env.PATH = `${bin}:/usr/bin:/bin`;
  return () => {
    process.env.PATH = before;
  };
}
