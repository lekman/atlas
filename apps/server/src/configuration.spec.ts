import { describe, expect, test } from "bun:test";

import { readConfiguration } from "./configuration";
import { defaultDispatcherSettings } from "./dispatcher-rules";

describe("the configuration", () => {
  test("listens on the loopback address unless told otherwise", () => {
    const configuration = readConfiguration({});
    expect(configuration.hostname).toBe("127.0.0.1");
    expect(configuration.port).toBe(7400);
    expect(configuration.seed).toEqual({ kind: "none" });
    expect(configuration.databasePath).toEndWith("Atlas/atlas.db");
  });

  test("reads the environment and refuses a bad port", () => {
    expect(
      readConfiguration({ ATLAS_PORT: "7500", ATLAS_SEED: "fixtures" }),
    ).toMatchObject({ port: 7500, seed: { kind: "fixtures" } });
    expect(() => readConfiguration({ ATLAS_PORT: "port" })).toThrow();
  });

  test("seeds from a .json file, and refuses any other seed", () => {
    expect(readConfiguration({ ATLAS_SEED: "/data/seed.json" }).seed).toEqual({
      kind: "file",
      path: "/data/seed.json",
    });
    expect(() => readConfiguration({ ATLAS_SEED: "real" })).toThrow();
  });

  test("reads the machine's commands and files", () => {
    expect(
      readConfiguration({ ATLAS_ROSTER: " /srv/commander.json " }).rosterFile,
    ).toBe("/srv/commander.json");
  });
});

describe("the dispatcher in the configuration", () => {
  const github = { ATLAS_GITHUB_STATE_DIR: "/tmp/gh-events" };

  test("is on with the defaults whenever GitHub state is on", () => {
    expect(readConfiguration(github).dispatcher).toEqual({
      settings: defaultDispatcherSettings,
      by: "atlas-dispatcher",
      githubCommand: "gh",
      sweepOpenAlerts: true,
    });
    expect(readConfiguration({}).dispatcher).toBeUndefined();
    expect(
      readConfiguration({ ...github, ATLAS_DISPATCHER: "off" }).dispatcher,
    ).toBeUndefined();
  });

  test("is on for the idle-with-work rule whenever live agent status is on", () => {
    const sessions = { ATLAS_SESSIONS_DIR: "/tmp/sessions" };
    expect(readConfiguration(sessions).dispatcher?.settings).toEqual(
      defaultDispatcherSettings,
    );
    expect(
      readConfiguration({ ...sessions, ATLAS_DISPATCHER: "off" }).dispatcher,
    ).toBeUndefined();
  });

  test("reads the tasks API for answer messages without GitHub state", () => {
    const configuration = readConfiguration({
      ATLAS_TASKS_API_URL: "http://tasks.test/mcp",
      ATLAS_TASKS_API_TOKEN_COMMAND: "printf token",
    });
    expect(configuration.messages).toEqual({
      url: "http://tasks.test/mcp",
      tokenCommand: "printf token",
    });
    expect(configuration.dispatcher).toBeUndefined();
    expect(readConfiguration({}).messages).toBeUndefined();
  });

  test("reads where the backup job writes its status", () => {
    const path = "/backups/status.json";
    expect(
      readConfiguration({ ATLAS_BACKUP_STATUS_FILE: path }).backupStatusFile,
    ).toBe(path);
    expect(readConfiguration({}).backupStatusFile).toBeUndefined();
  });
});
