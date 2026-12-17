import { describe, expect, it } from "bun:test";

import { createFakeRuntime } from "./fake";
import {
  cachedAt,
  describeError,
  Runtime,
  toolData,
  UNAUTHORISED,
} from "./runtime";
import { ErrorText } from "./runtime/error-text";
import { ToolResults } from "./runtime/results";

const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("runtime names", () => {
  it("are the class members importers know by their old names", () => {
    expect(UNAUTHORISED).toBe(ErrorText.unauthorised);
    expect(describeError).toBe(ErrorText.describe);
    expect(toolData).toBe(ToolResults.data);
    expect(cachedAt).toBe(ToolResults.cachedAt);
  });
});

describe("Runtime", () => {
  it("uses window.claude when the page has one, with connectors", () => {
    const runtime = Runtime.fromWindow({ claude: createFakeRuntime() });
    expect(runtime.present).toBe(true);
    expect(runtime.connectors).toBe(true);
  });

  it("has no connectors when told so or without a host", () => {
    expect(
      new Runtime(createFakeRuntime(), { connectors: false }).connectors,
    ).toBe(false);
    expect(new Runtime(null).connectors).toBe(false);
    const some = new Runtime(createFakeRuntime(), {
      connectors: ["monday.com"],
    });
    expect(some.connectors).toBe(false);
    expect(some.hasConnector("monday.com")).toBe(true);
    expect(some.hasConnector("GitHub")).toBe(false);
    expect(new Runtime(createFakeRuntime()).hasConnector("GitHub")).toBe(true);
  });

  it("has no host and refuses every request without a runtime", async () => {
    const runtime = new Runtime(null);
    expect(await runtime.host()).toBeNull();
    await expect(runtime.write("board/x", 1)).rejects.toEqual({
      code: "not_granted",
    });
    await expect(runtime.remove("board/x")).rejects.toEqual({
      code: "not_granted",
    });
    const errors: unknown[] = [];
    runtime.watch("s", "t", null, {
      onData: () => undefined,
      onError: (e) => errors.push(e),
    });
    runtime.subscribe(
      "board/x",
      () => undefined,
      (e) => errors.push(e),
    );
    await tick();
    expect(errors).toEqual([{ code: "not_granted" }, { code: "not_granted" }]);
  });

  it("stamps live data with the time it was given", async () => {
    const now = new Date("2026-11-01T10:00:00Z");
    const fake = createFakeRuntime({
      tools: { "s/t": () => ({ payload: 1 }) },
    });
    const runtime = new Runtime(fake, { now: () => now });
    const seen: Array<[unknown, number]> = [];
    const stop = runtime.watch("s", "t", null, {
      onData: (data, at) => seen.push([data, at]),
    });
    await tick();
    stop();
    expect(seen[0]).toEqual([1, now.getTime()]);
  });
});
