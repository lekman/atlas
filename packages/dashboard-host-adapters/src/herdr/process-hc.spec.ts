import { afterAll, describe, expect, test } from "bun:test";
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { HerdrError, HerdrTimeout } from "@atlas/dashboard-host";
import { ProcessHc } from "./process-hc";

// A stand-in for hc: prints its arguments and HC_FROM, fails, sleeps or streams by its first argument.
const folder = mkdtempSync(join(tmpdir(), "process-hc-"));
const fake = join(folder, "hc");
writeFileSync(
  fake,
  `#!/bin/sh
case "$1" in
  echo) shift; printf '%s|' "$@" "\${HC_FROM:-none}" ;;
  json-error) printf '{"error": {"message": "no terminal t9"}}'; exit 1 ;;
  plain-error) printf 'first line\\nsecond\\n' >&2; exit 2 ;;
  silent-error) exit 2 ;;
  sleep) sleep 5 ;;
  stdin) cat ;;
  events) printf 'one\\ntwo\\nthree' ;;
esac
`,
);
chmodSync(fake, 0o755);
const hc = new ProcessHc({
  path: fake,
  environment: { PATH: "/usr/bin:/bin", HC_FROM: "t3" },
});
const text = (bytes: Uint8Array) => new TextDecoder().decode(bytes);

afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("ProcessHc", () => {
  test("runs hc without the HC_ variables", async () => {
    expect(await hc.text(["echo", "read", "t3"], 5)).toBe("read|t3|none|");
    expect(text(await hc.bytes(["echo", "x"], 5))).toBe("x|none|");
  });

  test("a failure says what hc said, or that it failed", async () => {
    await expect(hc.text(["json-error"], 5)).rejects.toThrow("no terminal t9");
    await expect(hc.text(["plain-error"], 5)).rejects.toThrow(/^first line$/);
    await expect(hc.text(["silent-error"], 5)).rejects.toThrow(
      "hc silent-error failed",
    );
    expect(text(await hc.bytes(["silent-error"], 5))).toBe("");
  });

  test("running out of time is a timeout for text, a plain error for bytes", async () => {
    const late = hc.text(["sleep"], 0.1);
    await expect(late).rejects.toBeInstanceOf(HerdrTimeout);
    await expect(late).rejects.toThrow("hc sleep took longer than 0.1 seconds");
    const bytes = hc.bytes(["sleep"], 0.1);
    await expect(bytes).rejects.toBeInstanceOf(HerdrError);
    await expect(bytes).rejects.not.toBeInstanceOf(HerdrTimeout);
  });

  test("passes standard input", async () => {
    const run = await hc.withInput(
      ["stdin"],
      new TextEncoder().encode("tar"),
      5,
    );
    expect(run.exitCode).toBe(0);
    expect(text(run.stdout)).toBe("tar");
    await expect(
      hc.withInput(["sleep"], new Uint8Array(), 0.1),
    ).rejects.toBeInstanceOf(HerdrTimeout);
  });

  test("follows output line by line", async () => {
    const lines: string[] = [];
    await hc.follow(["events"], (line) => lines.push(line));
    expect(lines).toEqual(["one\n", "two\n", "three"]);
  });

  test("says Herdr isn't installed when hc is not there", async () => {
    const missing = new ProcessHc({ path: "/nonexistent/hc", environment: {} });
    expect(missing.installed()).toBe(false);
    await expect(missing.text(["read", "t3"], 5)).rejects.toThrow(
      "Herdr isn't installed on this computer (no hc at /nonexistent/hc)",
    );
    const lines: string[] = [];
    await missing.follow(["events"], (line) => lines.push(line));
    expect(lines).toEqual([]);
  });
});
