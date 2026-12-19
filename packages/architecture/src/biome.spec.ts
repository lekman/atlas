import { afterAll, describe, expect, it } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";

import { Biome } from "./biome";

const root = resolve(import.meta.dir, "../../..");
const scratch = mkdtempSync(join(tmpdir(), "atlas-biome-"));
afterAll(() => rmSync(scratch, { recursive: true, force: true }));

/** Lints files in a scratch repository that uses the real biome.jsonc and @lekman/biome-config. */
async function lint(files: Record<string, string>): Promise<string[]> {
  mkdirSync(join(scratch, "node_modules/.bin"), { recursive: true });
  symlinkSync(
    join(root, "node_modules/.bin/biome"),
    join(scratch, "node_modules/.bin/biome"),
  );
  symlinkSync(
    join(root, "node_modules/@lekman"),
    join(scratch, "node_modules/@lekman"),
  );
  const config = (await Bun.file(join(root, "biome.jsonc")).text()).replace(
    /"vcs": \{[^}]*\},/,
    "",
  );
  writeFileSync(join(scratch, "biome.jsonc"), config);
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(scratch, path)), { recursive: true });
    writeFileSync(join(scratch, path), text);
  }
  return Biome.run(scratch, Object.keys(files)).map(
    (f) => `${f.path} ${f.rule}`,
  );
}

describe("Biome's rules", () => {
  it("finds each breach and passes each keeper", async () => {
    const found = await lint({
      "packages/x/src/loose.ts": "export function loose() { return 1; }\n",
      "packages/x/src/clock.ts":
        "export class C { static t() { return Date.now(); } }\n",
      "packages/x/src/request.ts":
        'export class R { static g() { return fetch("x"); } }\n',
      "packages/x/src/index.ts":
        'export { C } from "./clock";\nconst leaked = 1;\n',
      "packages/x/src/types.ts":
        "export type T = { a: number };\nexport class Wrong {}\n",
      "packages/x/views/P/P.view.tsx":
        "export interface PProps { a: string }\nexport type QProps = Readonly<{ a: string }>;\n",
      "packages/x/src/kept.ts":
        "export class Kept { static add(a: number, b: number) { return a + b; } }\n",
      "packages/x/src/fallback.ts":
        "export class F { static p(t: string) { try { return JSON.parse(t); } catch { return null; } } }\n",
      "packages/x/src/long.ts": `export class L { static f() {\n  let a = 1;\n${"  a += 1;\n".repeat(85)}  return a;\n} }\n`,
    });
    expect(found.sort()).toEqual([
      "packages/x/src/clock.ts logic-takes-now",
      "packages/x/src/fallback.ts catch-returns-fallback",
      "packages/x/src/index.ts barrel-only-reexports",
      "packages/x/src/long.ts function-length",
      "packages/x/src/loose.ts logic-static-classes",
      "packages/x/src/request.ts no-requests",
      "packages/x/src/types.ts types-hold-types",
      "packages/x/views/P/P.view.tsx props-readonly",
    ]);
  });

  it("reads Biome's JSON report", () => {
    const report = JSON.stringify({
      diagnostics: [
        {
          severity: "error",
          category: "plugin",
          message: "No (atlas: no-requests).",
          location: { path: "a.ts", start: { line: 3 } },
        },
        {
          severity: "error",
          category: "plugin",
          message:
            "Too long (architecture/function-length: https://example.test/#function-length).",
          location: { path: "b.ts", start: { line: 1 } },
        },
        { severity: "warning", category: "plugin", message: "Skip." },
      ],
    });
    expect(Biome.findings(`noise ${report}`)).toEqual([
      { path: "a.ts", rule: "no-requests", message: "line 3: No." },
      { path: "b.ts", rule: "function-length", message: "line 1: Too long." },
    ]);
    expect(Biome.command("biome", ["a.ts"]).slice(0, 2)).toEqual([
      "biome",
      "lint",
    ]);
  });
});
