import { describe, expect, test } from "bun:test";

import { readSeed, readTasks } from "./configuration-data";

describe("readSeed", () => {
  test("is none unless set, and reads fixtures or a .json file", () => {
    expect(readSeed(undefined)).toEqual({ kind: "none" });
    expect(readSeed("")).toEqual({ kind: "none" });
    expect(readSeed("fixtures")).toEqual({ kind: "fixtures" });
    expect(readSeed("/data/seed.json")).toEqual({
      kind: "file",
      path: "/data/seed.json",
    });
  });

  test("refuses any other seed", () => {
    expect(() => readSeed("real")).toThrow("ATLAS_SEED must be fixtures");
  });
});

describe("the task database settings", () => {
  const base = {
    ATLAS_TASKS_HOST: "127.0.0.1",
    ATLAS_TASKS_DATABASE: "tasks",
    ATLAS_TASKS_USER: "reader",
  };

  test("are off unless ATLAS_TASKS_HOST is set", () => {
    expect(readTasks({})).toBeUndefined();
  });

  test("read the environment, with a default port and poll", () => {
    expect(
      readTasks({ ...base, ATLAS_TASKS_PASSWORD_COMMAND: " printf secret " }),
    ).toEqual({
      hostname: "127.0.0.1",
      port: 5432,
      database: "tasks",
      username: "reader",
      passwordCommand: "printf secret",
      pollSeconds: 30,
    });
  });

  test("refuse a missing database or user, a bad port or a bad poll", () => {
    expect(() => readTasks({ ATLAS_TASKS_HOST: "127.0.0.1" })).toThrow();
    expect(() => readTasks({ ...base, ATLAS_TASKS_PORT: "port" })).toThrow();
    expect(() =>
      readTasks({ ...base, ATLAS_TASKS_POLL_SECONDS: "0" }),
    ).toThrow();
    expect(
      readTasks({ ...base, ATLAS_TASKS_POLL_SECONDS: "5" })?.pollSeconds,
    ).toBe(5);
    expect(() =>
      readTasks({ ...base, ATLAS_TASKS_POLL_SECONDS: "2592000" }),
    ).toThrow("ATLAS_TASKS_POLL_SECONDS must be at most 2147483");
  });

  test("read the clients to keep, and refuse an id that is not one", () => {
    expect(
      readTasks({ ...base, ATLAS_TASKS_CLIENTS: " meridian , kestrel ," })
        ?.clients,
    ).toEqual(["meridian", "kestrel"]);
    expect(readTasks(base)?.clients).toBeUndefined();
    expect(() =>
      readTasks({ ...base, ATLAS_TASKS_CLIENTS: "Meridian Bank" }),
    ).toThrow("client ids joined by commas");
  });
});
