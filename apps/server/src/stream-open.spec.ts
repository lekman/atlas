import { describe, expect, test } from "bun:test";

import { openDatabase } from "./database";
import { openStream, type StreamRegistry } from "./stream-open";

/** A registry and the context to open one stream on an empty database. */
function setup() {
  const registry: StreamRegistry = { writers: new Set(), closers: new Set() };
  const context = {
    registry,
    database: openDatabase(":memory:"),
    build: "b1",
    after: undefined,
    toFrame: () => "",
  };
  return { registry, context };
}

describe("opening a stream", () => {
  test("registers the stream and sends the build first", async () => {
    const { registry, context } = setup();
    const response = openStream(
      new Request("http://atlas.test/stream"),
      context,
    );
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const reader = response.body?.getReader();
    const first = await reader?.read();
    expect(new TextDecoder().decode(first?.value)).toContain('"build":"b1"');
    expect(registry.writers.size).toBe(1);
    for (const finish of [...registry.closers]) finish();
    expect(registry.writers.size).toBe(0);
  });

  test("a request that already left is never registered", () => {
    const { registry, context } = setup();
    const controller = new AbortController();
    controller.abort();
    openStream(
      new Request("http://atlas.test/stream", { signal: controller.signal }),
      context,
    );
    expect(registry.writers.size).toBe(0);
  });
});
