// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
import { afterEach, describe, expect, test } from "bun:test";

import { matchingData, registryItem } from "../tests/fixtures/github";
import {
  readerHarness,
  registryText,
  type ReaderHarness,
} from "../tests/fixtures/github-reader";
import { noGithubSource, readerHealth } from "./github-reader-health";
import { readRegistry } from "./github-reader-registry";

let harness: ReaderHarness | undefined;
afterEach(() => harness?.remove());

describe("the health", () => {
  test("is ok and empty with no GitHub source", () => {
    expect(noGithubSource).toMatchObject({
      source: "none",
      ok: true,
      items: 0,
    });
  });

  test("is not ok before the registry is read", () => {
    const { state } = (harness = readerHarness());
    expect(readerHealth(state, matchingData)).toMatchObject({
      source: "gh-events",
      ok: false,
      stale: false,
      error: "registry.json has not been read yet",
      lastEventAt: null,
    });
  });

  test("counts the registry's items once it is read", () => {
    const { state, write } = (harness = readerHarness());
    write("registry.json", registryText([registryItem()]));
    readRegistry(state);
    expect(readerHealth(state, matchingData)).toMatchObject({
      ok: true,
      stale: false,
      error: null,
      items: 1,
      matched: 1,
    });
  });
});
