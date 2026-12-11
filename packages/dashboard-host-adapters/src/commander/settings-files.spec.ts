import { afterAll, describe, expect, test } from "bun:test";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { SettingsFiles } from "./settings-files";

const folder = mkdtempSync(join(tmpdir(), "settings-files-"));
afterAll(() => rmSync(folder, { recursive: true, force: true }));

describe("SettingsFiles.address", () => {
  test("gives the url without slashes at its end, and the token", async () => {
    const path = join(folder, "commander.json");
    writeFileSync(
      path,
      JSON.stringify({ url: "https://mini.example.test//", token: "t" }),
    );
    expect(await SettingsFiles.address(path, "missing")).toEqual({
      url: "https://mini.example.test",
      token: "t",
    });
  });

  test("says the file is missing in the words given, and never quotes a broken one", async () => {
    await expect(
      SettingsFiles.address(join(folder, "none.json"), "atlas.json isn't here"),
    ).rejects.toThrow("atlas.json isn't here");
    const path = join(folder, "atlas.json");
    writeFileSync(path, "token-like-text");
    await expect(SettingsFiles.address(path, "missing")).rejects.toThrow(
      /^atlas\.json isn't JSON$/,
    );
    writeFileSync(path, "[1]");
    await expect(SettingsFiles.address(path, "missing")).rejects.toThrow(
      "'list' object has no attribute 'get'",
    );
  });
});
