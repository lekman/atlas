import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { TarArchive } from "./tar-archive";
import type { UploadFile } from "./types";
import { UploadFiles } from "./upload-files";
import { UPLOAD_SCRIPT } from "./upload-script";

const bytes = (text: string) => new TextEncoder().encode(text);
const encoded = (text: string) => Buffer.from(text).toString("base64");

// Runs the upload script with a made-up temporary folder.
describe("UploadScript", () => {
  let root = "";

  beforeEach(() => {
    root = realpathSync(mkdtempSync(join(tmpdir(), "upload-script-")));
  });

  afterEach(() => rmSync(root, { recursive: true, force: true }));

  const runWith = async (input: Uint8Array) => {
    const run = Bun.spawn(["/bin/sh", "-c", UPLOAD_SCRIPT, "sh", "server-t8"], {
      env: { TMPDIR: root, PATH: "/usr/bin:/bin" },
      stdin: input,
      stdout: "pipe",
      stderr: "pipe",
    });
    const [stdout, stderr] = await Promise.all([
      new Response(run.stdout).text(),
      new Response(run.stderr).text(),
    ]);
    return { returncode: await run.exited, stdout, stderr };
  };
  const runScript = (files: UploadFile[]) => runWith(TarArchive.of(files));

  test("writes each file into a new folder", async () => {
    const run = await runScript([
      { name: "a.txt", data: bytes("alpha") },
      { name: "b.png", data: Uint8Array.of(0x89, 0x50, 0x4e, 0x47) },
    ]);
    expect(run.returncode, run.stderr).toBe(0);
    const folder = run.stdout.trim();
    expect(
      folder.startsWith(join(root, "atlas-uploads", "server-t8", "up.")),
    ).toBe(true);
    expect(readFileSync(join(folder, "a.txt"), "utf8")).toBe("alpha");
    expect(readdirSync(folder).sort()).toEqual(["a.txt", "b.png"]);
    const again = await runScript([{ name: "a.txt", data: bytes("x") }]);
    expect(again.stdout.trim()).not.toBe(folder);
  });

  test("names that differ only in case all land", async () => {
    const files = UploadFiles.decode(
      ["Plan.md", "plan.md"].map((n) => ({ name: n, data: encoded(n) })),
    );
    const run = await runScript(files);
    expect(run.returncode, run.stderr).toBe(0);
    const folder = run.stdout.trim();
    for (const { name, data } of files)
      expect(Array.from(readFileSync(join(folder, name)))).toEqual(
        Array.from(data),
      );
    expect(readdirSync(folder)).toHaveLength(2);
  });

  test("a failed upload leaves no folder", async () => {
    const broken = TarArchive.of([
      { name: "a.txt", data: new Uint8Array(4096).fill(120) },
    ]).slice(0, 1024);
    const run = await runWith(broken);
    expect(run.returncode, run.stderr).toBe(6);
    expect(readdirSync(join(root, "atlas-uploads", "server-t8"))).toEqual([]);
  });

  test("refuses a linked upload folder", async () => {
    const outside = join(root, "outside");
    mkdirSync(outside);
    symlinkSync(outside, join(root, "atlas-uploads"));
    const run = await runScript([{ name: "a.txt", data: bytes("x") }]);
    expect(run.returncode).toBe(4);
    expect(readdirSync(outside)).toEqual([]);
  });

  test("refuses a linked terminal folder", async () => {
    const outside = join(root, "outside");
    mkdirSync(outside);
    mkdirSync(join(root, "atlas-uploads"));
    symlinkSync(outside, join(root, "atlas-uploads", "server-t8"));
    expect(
      (await runScript([{ name: "a.txt", data: bytes("x") }])).returncode,
    ).toBe(4);
    expect(readdirSync(outside)).toEqual([]);
  });
});
