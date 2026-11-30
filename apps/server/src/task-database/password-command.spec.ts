import { describe, expect, test } from "bun:test";

import {
  PasswordCommand,
  PasswordCommandFailed,
  passwordFromCommand,
  splitCommand,
} from "./password-command";

describe("PasswordCommand", () => {
  test("splits on spaces and keeps quoted arguments together, expanding nothing", () => {
    expect(
      PasswordCommand.split(
        `security find-generic-password -s "atlas tasks" -w`,
      ),
    ).toEqual(["security", "find-generic-password", "-s", "atlas tasks", "-w"]);
    expect(splitCommand("echo '$HOME' ; ls")).toEqual([
      "echo",
      "$HOME",
      ";",
      "ls",
    ]);
  });

  test("reads the password once and trims it", async () => {
    const password = passwordFromCommand("printf ' invented-password \\n'");
    expect(await password()).toBe("invented-password");
    expect(await password()).toBe("invented-password");
  });

  test("a failing command rejects with no output in the error", async () => {
    const password = PasswordCommand.reader("false");
    await expect(password()).rejects.toBeInstanceOf(PasswordCommandFailed);
  });
});
