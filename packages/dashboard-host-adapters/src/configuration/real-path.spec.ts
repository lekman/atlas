import { afterAll, describe, expect, test } from "bun:test";
import {
  mkdirSync,
  mkdtempSync,
  realpathSync,
  rmSync,
  symlinkSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { RealPath } from "./real-path";

const root = realpathSync(mkdtempSync(join(tmpdir(), "real-path-")));
afterAll(() => rmSync(root, { recursive: true, force: true }));

describe("RealPath", () => {
  test("expands ~ from the home folder given", () => {
    mkdirSync(join(root, "home", "Vault"), { recursive: true });
    expect(RealPath.of("~/Vault", join(root, "home"))).toBe(
      join(root, "home", "Vault"),
    );
    expect(RealPath.of("~", join(root, "home"))).toBe(join(root, "home"));
  });

  test("follows links, and keeps the part that does not exist", () => {
    mkdirSync(join(root, "real"));
    symlinkSync(join(root, "real"), join(root, "link"));
    expect(
      RealPath.of(join(root, "link", "missing", "..", "Dashboard.md"), "/h"),
    ).toBe(join(root, "real", "Dashboard.md"));
    expect(RealPath.of(join(root, "link", "not", "here"), "/h")).toBe(
      join(root, "real", "not", "here"),
    );
  });

  test("follows a link before the `..` after it, as Python does", () => {
    mkdirSync(join(root, "deep", "sub"), { recursive: true });
    mkdirSync(join(root, "deep", "Vault"));
    symlinkSync(join(root, "deep", "sub"), join(root, "jump"));
    expect(RealPath.of(`${root}/jump/../Vault`, "/h")).toBe(
      join(root, "deep", "Vault"),
    );
    expect(RealPath.of("jump/../Vault", "/h", root)).toBe(
      join(root, "deep", "Vault"),
    );
  });
});
