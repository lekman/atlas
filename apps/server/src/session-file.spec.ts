import { describe, expect, test } from "bun:test";

import { parseSessionFile } from "./session-file";
import { sessionFile } from "./tests/session-fixtures";

describe("session files", () => {
  test("keep only the fields Atlas reads", () => {
    const parsed = parseSessionFile(sessionFile(4321, " Invoices ", "busy"), 1);
    expect(parsed).toEqual({
      pid: 4321,
      name: "Invoices",
      status: "busy",
      sessionId: "00000004321-aaaa-bbbb-cccc-000000000000",
      statusUpdatedAt: 1,
      entrypoint: "sdk-cli",
      cwd: "/Users/example/projects/sample-app",
      startedAt: 1,
    });
    for (const dropped of ["version", "kind", "nameSource", "updatedAt"])
      expect(parsed).not.toHaveProperty(dropped);
  });

  test("read the newer states as the nearest of busy, waiting and idle", () => {
    expect(parseSessionFile('{"status":"running"}', 1)?.status).toBe("busy");
    expect(parseSessionFile('{"status":"requires_action"}', 1)?.status).toBe(
      "waiting",
    );
    expect(parseSessionFile('{"status":"shell"}', 1)?.status).toBe("idle");
  });

  test("take the process id from the file name when the file has none", () => {
    expect(parseSessionFile('{"status":"idle"}', 77)?.pid).toBe(77);
  });

  test("refuse text that is half written or has another shape", () => {
    expect(parseSessionFile('{"status":"bu', 1)).toBeUndefined();
    expect(parseSessionFile('{"status":"thinking"}', 1)).toBeUndefined();
    expect(parseSessionFile("[]", 1)).toBeUndefined();
    expect(parseSessionFile('{"status":"idle","pid":-1}', 0)).toBeUndefined();
  });

  test("read leniently: a field of the wrong type is dropped, not fatal", () => {
    expect(
      parseSessionFile('{"status":"idle","name":42,"statusUpdatedAt":"x"}', 5),
    ).toEqual({ pid: 5, status: "idle", statusUpdatedAt: 0 });
  });

  test("refuse a status that is only an inherited property name", () => {
    expect(parseSessionFile('{"status":"toString"}', 1)).toBeUndefined();
    expect(parseSessionFile('{"status":"constructor"}', 1)).toBeUndefined();
  });

  test("drop a time a date cannot hold", () => {
    const tooLate = 8_640_000_000_000_001;
    expect(
      parseSessionFile(
        JSON.stringify({
          status: "busy",
          statusUpdatedAt: tooLate,
          startedAt: tooLate,
          lastCallAt: -tooLate,
        }),
        5,
      ),
    ).toEqual({ pid: 5, status: "busy", statusUpdatedAt: 0 });
  });
});
