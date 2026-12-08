import { describe, expect, test } from "bun:test";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readDispatcher } from "./configuration-dispatcher";
import { defaultDispatcherSettings } from "./dispatcher-rules";

describe("the dispatcher configuration", () => {
  test("is on with the defaults unless ATLAS_DISPATCHER is off", () => {
    expect(readDispatcher({})).toEqual({
      settings: defaultDispatcherSettings,
      by: "atlas-dispatcher",
      githubCommand: "gh",
      sweepOpenAlerts: true,
    });
    expect(readDispatcher({ ATLAS_DISPATCHER: "off" })).toBeUndefined();
  });

  test("reads the tasks API and Commander, each with its token command", () => {
    expect(
      readDispatcher({
        ATLAS_TASKS_API_URL: "http://tasks.test/mcp",
        ATLAS_TASKS_API_TOKEN_COMMAND: "printf token",
        ATLAS_COMMANDER_URL: "http://commander.test",
        ATLAS_COMMANDER_TOKEN_COMMAND: "printf token",
        ATLAS_GITHUB_COMMAND: " /opt/bin/gh ",
      }),
    ).toMatchObject({
      tasksApi: { url: "http://tasks.test/mcp", tokenCommand: "printf token" },
      commander: { url: "http://commander.test", tokenCommand: "printf token" },
      githubCommand: "/opt/bin/gh",
    });
  });

  test("refuses an address without its token command", () => {
    expect(() =>
      readDispatcher({ ATLAS_TASKS_API_URL: "http://tasks.test" }),
    ).toThrow("set together");
  });

  test("reads the dispatcher file from disk", () => {
    const folder = mkdtempSync(join(tmpdir(), "atlas-dispatcher-file-"));
    const path = join(folder, "dispatcher.json");
    writeFileSync(
      path,
      JSON.stringify({ by: "dispatcher-test", sweepOpenAlerts: false }),
    );
    expect(readDispatcher({ ATLAS_DISPATCHER_FILE: path })).toMatchObject({
      by: "dispatcher-test",
      sweepOpenAlerts: false,
    });
  });
});
