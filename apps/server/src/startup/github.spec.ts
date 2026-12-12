import { describe, expect, test } from "bun:test";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { readConfiguration } from "../configuration";
import { openDatabase } from "../database";
import { GithubStartup } from "./github";

describe("GithubStartup", () => {
  test("wires nothing without gh-events' folder", () => {
    const parts = GithubStartup.create(
      readConfiguration({}),
      openDatabase(":memory:"),
    );
    expect(parts).toEqual({});
  });

  test("wires the reader, with the dispatcher unless it is off", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-github-"));
    const database = openDatabase(":memory:");
    const on = GithubStartup.create(
      readConfiguration({ ATLAS_GITHUB_STATE_DIR: directory }),
      database,
    );
    expect(on.github).toBeDefined();
    expect(on.dispatcher).toBeDefined();
    const off = GithubStartup.create(
      readConfiguration({
        ATLAS_GITHUB_STATE_DIR: directory,
        ATLAS_DISPATCHER: "off",
      }),
      database,
    );
    expect(off.github).toBeDefined();
    expect(off.dispatcher).toBeUndefined();
  });

  test("wires the pull request cards with GitHub state, unless they are off", () => {
    const directory = mkdtempSync(join(tmpdir(), "atlas-github-"));
    const database = openDatabase(":memory:");
    const on = GithubStartup.create(
      readConfiguration({ ATLAS_GITHUB_STATE_DIR: directory }),
      database,
    );
    expect(on.pullRequests).toBeDefined();
    const off = GithubStartup.create(
      readConfiguration({
        ATLAS_GITHUB_STATE_DIR: directory,
        ATLAS_PULL_REQUESTS: "off",
      }),
      database,
    );
    expect(off.pullRequests).toBeUndefined();
  });
});
