/**
 * Reads gh-events' `registry.json` for the GitHub reader. A version Atlas
 * does not know is not guessed at, and a pull request whose checks turned
 * green becomes a `checks_passed` signal (see `github-signals.ts`). Alerts
 * already open can be swept into signals once.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";

import {
  contractVersion,
  parseRegistry,
  type Registry,
} from "./github-contract";
import { referenceKey } from "./github-matching";
import { handle } from "./github-reader-lines";
import { report, type ReaderState } from "./github-reader-state";
import { keyKnown, storePullRequests } from "./github-reader-store";
import { alertKeyPrefix, checksPassed, sweptAlert } from "./github-signals";
import { failureName } from "./task-cache";

/** Keeps each pull request's closed issues and checks, writing only what changed. */
export function rememberPullRequests(
  state: ReaderState,
  current: Registry,
): void {
  const seenAt = state.now().toISOString();
  const { pullRequests } = state.memory;
  const changed = current.items.filter((item) => {
    if (item.kind !== "pr") return false;
    const before = pullRequests.get(referenceKey(item.repo, item.number));
    return (
      !before ||
      before.ci !== item.ci ||
      before.closes.join(",") !== item.closes.join(",")
    );
  });
  if (!changed.length) return;
  for (const item of changed) {
    const before = pullRequests.get(referenceKey(item.repo, item.number));
    const passed = checksPassed(item, before, current.generatedAt);
    if (passed) state.derived.push(passed);
  }
  storePullRequests(state, changed, seenAt);
}

/** Reads `registry.json`. Returns whether what it says changed. */
export function readRegistry(state: ReaderState): boolean {
  let text: string;
  try {
    text = readFileSync(join(state.directory, "registry.json"), "utf8");
  } catch (error) {
    state.registryError =
      failureName(error) === "ENOENT"
        ? "registry.json is missing"
        : `registry.json could not be read (${failureName(error)})`;
    report(state, "registry", state.registryError);
    return false;
  }
  const read = parseRegistry(text, state.now());
  if (read.kind === "refused") {
    state.registryError = `registry.json version ${typeof read.version === "number" ? read.version : "unknown"} is not supported; Atlas reads version ${contractVersion}`;
    report(state, "registry", state.registryError);
    // A version Atlas does not know is not guessed at.
    const changed = state.registry !== undefined;
    state.registry = undefined;
    state.registryHash = undefined;
    return changed;
  }
  if (read.kind === "invalid") {
    state.registryError = "registry.json does not match the contract";
    report(state, "registry", state.registryError);
    return false;
  }
  state.registryError = null;
  report(state, "registry", undefined);
  const hash = String(Bun.hash(JSON.stringify(read.registry.items)));
  const changed = hash !== state.registryHash;
  if (changed)
    state.log(
      `GitHub registry: ${read.registry.items.length} items, ${read.registry.skipped} skipped`,
    );
  state.registry = read.registry;
  state.registryHash = hash;
  rememberPullRequests(state, read.registry);
  return changed;
}

/**
 * Records each open alert once as a `swept` signal, unless its `opened`
 * line was read. Runs after the events, so an alert opened in the same
 * poll is not swept as well.
 */
export function sweepAlerts(state: ReaderState): void {
  const { connection, registry } = state;
  if (!state.sweepOpenAlerts || !connection || !registry) return;
  const dataset = connection.dataset();
  for (const alert of registry.alerts) {
    const prefix = alertKeyPrefix(alert.repo, alert.alert_type, alert.number);
    if (keyKnown(state.database, `${prefix}:opened`)) continue;
    handle(state, sweptAlert(alert, registry.generatedAt), dataset);
  }
}
