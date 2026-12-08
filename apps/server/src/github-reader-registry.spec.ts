import { afterEach, describe, expect, test } from "bun:test";

import { pullRequest, registryItem } from "../tests/fixtures/github";
import {
  readerHarness,
  registryText,
  type ReaderHarness,
} from "../tests/fixtures/github-reader";
import {
  readRegistry,
  rememberPullRequests,
  sweepAlerts,
} from "./github-reader-registry";

let harness: ReaderHarness;
afterEach(() => harness.remove());

describe("readRegistry", () => {
  test("says when registry.json is missing", () => {
    harness = readerHarness();
    expect(readRegistry(harness.state)).toBe(false);
    expect(harness.state.registryError).toBe("registry.json is missing");
    expect(harness.logged).toEqual([
      "GitHub registry: registry.json is missing",
    ]);
  });

  test("reads a registry, and reports a change only once", () => {
    harness = readerHarness();
    harness.write("registry.json", registryText([registryItem()]));
    expect(readRegistry(harness.state)).toBe(true);
    expect(readRegistry(harness.state)).toBe(false);
    expect(harness.state.registryError).toBeNull();
    expect(harness.state.registry?.items).toHaveLength(1);
    expect(harness.logged).toEqual(["GitHub registry: 1 items, 0 skipped"]);
  });

  test("drops the registry for a version it does not know", () => {
    harness = readerHarness();
    harness.write("registry.json", registryText([registryItem()]));
    readRegistry(harness.state);
    harness.write("registry.json", registryText([], { version: 9 }));
    expect(readRegistry(harness.state)).toBe(true);
    expect(harness.state.registry).toBeUndefined();
    expect(harness.state.registryError).toContain("version 9 is not supported");
  });

  test("keeps the last registry when the file does not match the contract", () => {
    harness = readerHarness();
    harness.write("registry.json", "[]");
    expect(readRegistry(harness.state)).toBe(false);
    expect(harness.state.registryError).toBe(
      "registry.json does not match the contract",
    );
  });
});

describe("rememberPullRequests", () => {
  test("derives a checks_passed signal when a pull request's checks turn green", () => {
    harness = readerHarness();
    const registry = (ci: "PENDING" | "SUCCESS") => ({
      generatedAt: "2026-10-24T10:00:00.000Z",
      intervalSeconds: 60,
      accountsStale: 0,
      items: [pullRequest({ number: 20, ci })],
      alerts: [],
      skipped: 0,
    });
    rememberPullRequests(harness.state, registry("PENDING"));
    expect(harness.state.derived).toEqual([]);
    rememberPullRequests(harness.state, registry("SUCCESS"));
    expect(harness.state.derived.map((happening) => happening.event)).toEqual([
      "checks_passed",
    ]);
  });
});

describe("sweepAlerts", () => {
  const alert = {
    kind: "alert",
    repo: "example-org/sample-app",
    number: 3,
    url: "https://github.com/example-org/sample-app/security/dependabot/3",
    account: "example-login",
    client: "ashgrove",
    alert_type: "dependabot",
    severity: "high",
    package: "left-pad",
    state: "OPEN",
    review: null,
    ci: null,
    mergeable: null,
    sha: null,
    closes: [],
    since: "2026-10-24T09:00:00.000Z",
  };

  test("records each open alert once when sweeping is on", () => {
    harness = readerHarness({ sweepOpenAlerts: true });
    harness.write("registry.json", registryText([alert as never]));
    readRegistry(harness.state);
    sweepAlerts(harness.state);
    sweepAlerts(harness.state);
    expect(harness.recorded.map((event) => event.type)).toEqual(["signal"]);
  });

  test("records nothing when sweeping is off", () => {
    harness = readerHarness();
    harness.write("registry.json", registryText([alert as never]));
    readRegistry(harness.state);
    sweepAlerts(harness.state);
    expect(harness.recorded).toEqual([]);
  });
});
