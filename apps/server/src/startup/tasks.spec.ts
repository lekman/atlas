import { describe, expect, test } from "bun:test";

import { readConfiguration } from "../configuration";
import { TaskStartup } from "./tasks";

describe("TaskStartup", () => {
  test("has no cache without a task database", () => {
    expect(TaskStartup.cache(readConfiguration({}))).toBeUndefined();
  });

  test("makes a cache that has not read yet when a task database is set", () => {
    const cache = TaskStartup.cache(
      readConfiguration({
        ATLAS_TASKS_HOST: "tasks.invalid",
        ATLAS_TASKS_DATABASE: "tasks",
        ATLAS_TASKS_USER: "atlas",
        ATLAS_TASKS_CLIENTS: "kestrel,halcyon",
      }),
    );
    expect(cache?.current()).toBeUndefined();
    expect(cache?.health()).toMatchObject({ source: "postgres", ok: false });
  });
});
