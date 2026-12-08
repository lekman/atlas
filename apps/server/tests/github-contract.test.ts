import { describe, expect, test } from "bun:test";

import { isStale, parseEventLine, parseRegistry } from "../src";
import { pullRequest, registryItem, repository, sha } from "./fixtures/github";

const now = new Date("2026-10-24T12:00:00.000Z");

/** `registry.json` as gh-events writes it, with an account field Atlas never keeps. */
function registryText(
  items: unknown[],
  values: Record<string, unknown> = {},
): string {
  return JSON.stringify({
    version: 1,
    generatedAt: "2026-10-24T11:59:30.000Z",
    intervalSeconds: 60,
    accounts: [
      {
        login: "example-login",
        ok: true,
        polledAt: "2026-10-24T11:59:30.000Z",
        error: null,
      },
    ],
    items: items.map((item) => ({
      url: "https://github.com/example-org/sample-app/issues/7",
      account: "example-login",
      ...(item as object),
    })),
    ...values,
  });
}

describe("reading registry.json", () => {
  test("keeps valid items and drops fields it does not know", () => {
    const read = parseRegistry(
      registryText([registryItem(), { ...pullRequest(), labels: ["x"] }]),
      now,
    );
    if (read.kind !== "read") throw new Error(read.kind);
    expect(read.registry.items).toHaveLength(2);
    expect(read.registry.skipped).toBe(0);
    expect(read.registry.accountsStale).toBe(0);
    for (const item of read.registry.items) {
      expect(item).not.toHaveProperty("account");
      expect(item).not.toHaveProperty("labels");
    }
  });

  test("skips and counts an item with a value it does not know", () => {
    const read = parseRegistry(
      registryText([
        registryItem(),
        pullRequest({ ci: "NEUTRAL" as never }),
        registryItem({ kind: "discussion" as never }),
        registryItem({ repo: "not a repository" }),
      ]),
      now,
    );
    if (read.kind !== "read") throw new Error(read.kind);
    expect(read.registry.items).toHaveLength(1);
    expect(read.registry.skipped).toBe(3);
  });

  test("refuses a version it does not know", () => {
    expect(parseRegistry(registryText([], { version: 2 }), now)).toEqual({
      kind: "refused",
      version: 2,
    });
    expect(parseRegistry(registryText([], { version: "1" }), now).kind).toBe(
      "refused",
    );
  });

  test("calls anything else invalid", () => {
    expect(parseRegistry("{", now).kind).toBe("invalid");
    expect(parseRegistry("[]", now).kind).toBe("invalid");
    expect(
      parseRegistry(registryText([], { generatedAt: "yesterday" }), now).kind,
    ).toBe("invalid");
  });

  test("counts an account that failed or polled too long ago", () => {
    const read = parseRegistry(
      registryText([], {
        accounts: [
          { ok: false, polledAt: "2026-10-24T11:59:30.000Z" },
          { ok: true, polledAt: "2026-10-24T11:50:00.000Z" },
          { ok: true, polledAt: null },
          { ok: true, polledAt: "2026-10-24T11:59:30.000Z" },
        ],
      }),
      now,
    );
    if (read.kind !== "read") throw new Error(read.kind);
    expect(read.registry.accountsStale).toBe(3);
  });

  test("is stale after three poll intervals", () => {
    const read = parseRegistry(registryText([]), now);
    if (read.kind !== "read") throw new Error(read.kind);
    expect(isStale(read.registry, now)).toBe(false);
    expect(isStale(read.registry, new Date("2026-10-24T12:02:31.000Z"))).toBe(
      true,
    );
  });
});

describe("reading an events.jsonl line", () => {
  const line = {
    v: 1,
    key: `${repository}#12:ci_failed:${sha}`,
    event: "ci_failed",
    kind: "pr",
    repo: repository,
    number: 12,
    account: "example-login",
    client: "ashgrove",
    sha,
    at: "2026-10-24T11:00:00.000Z",
  };

  test("reads a line of the contract and drops the account", () => {
    const read = parseEventLine(JSON.stringify(line));
    if (read.kind !== "read") throw new Error(read.kind);
    expect(read.line).not.toHaveProperty("account");
    expect(read.line.event).toBe("ci_failed");
  });

  test("refuses a line without v, or with a v it does not know", () => {
    const { v: _v, ...noVersion } = line;
    expect(parseEventLine(JSON.stringify(noVersion)).kind).toBe("refused");
    expect(parseEventLine(JSON.stringify({ ...line, v: 2 })).kind).toBe(
      "refused",
    );
  });

  test("skips an event it does not know, or one of the wrong kind", () => {
    expect(
      parseEventLine(JSON.stringify({ ...line, event: "reopened" })).kind,
    ).toBe("skipped");
    expect(
      parseEventLine(JSON.stringify({ ...line, event: "issue_closed" })).kind,
    ).toBe("skipped");
    expect(parseEventLine("not json").kind).toBe("skipped");
    expect(parseEventLine("[1]").kind).toBe("skipped");
  });
});
