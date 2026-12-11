import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { rememberVessels, sessionName, trackedVessels } from "./session-state";

const SESSION = "9a2c3a17-1f1f-4e44-8281-947bc8d91990";
let home: string;

beforeEach(() => {
  home = mkdtempSync(join(tmpdir(), "atlas-plugin-"));
});
afterEach(() => rmSync(home, { recursive: true, force: true }));

const record = (file: string, text: string) => {
  const folder = join(home, ".claude", "sessions");
  mkdirSync(folder, { recursive: true });
  writeFileSync(join(folder, file), text);
};

describe("sessionName", () => {
  it("reads the record in another account's configuration folder when given one", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-account-"));
    mkdirSync(join(folder, "sessions"));
    writeFileSync(
      join(folder, "sessions", "1.json"),
      JSON.stringify({ sessionId: "s-account", name: "Roll Call" }),
    );
    expect(sessionName("/nowhere", "s-account", folder)).toBe("Roll Call");
    expect(sessionName("/nowhere", "s-account")).toBeNull();
  });

  it("is null when there are no session records", () => {
    expect(sessionName(home, SESSION)).toBeNull();
  });

  it("finds the session's record and skips one being written", () => {
    record("1.json", "{ half a rec");
    record("2.json", JSON.stringify({ sessionId: "other", name: "Meridian" }));
    record("3.json", JSON.stringify({ sessionId: SESSION, name: "Halcyon" }));
    record("notes.txt", "ignored");
    expect(sessionName(home, SESSION)).toBe("Halcyon");
  });

  it("is null for a name that is not safe to send", () => {
    record("1.json", JSON.stringify({ sessionId: SESSION, name: "a/b <c>" }));
    expect(sessionName(home, SESSION)).toBeNull();
  });
});

describe("trackedVessels and rememberVessels", () => {
  it("track and untrack vessels, and remove the folder once empty", () => {
    expect(trackedVessels(home, SESSION)).toEqual([]);
    rememberVessels(home, SESSION, ["subagent-a1", "subagent-b2"], []);
    expect(trackedVessels(home, SESSION).sort()).toEqual([
      "subagent-a1",
      "subagent-b2",
    ]);
    rememberVessels(home, SESSION, [], ["subagent-a1"]);
    expect(trackedVessels(home, SESSION)).toEqual(["subagent-b2"]);
    rememberVessels(home, SESSION, [], ["subagent-b2", "subagent-zz"]);
    expect(existsSync(join(home, "vessels", SESSION))).toBe(false);
  });
});
