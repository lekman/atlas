import { describe, expect, it } from "bun:test";

import { createFakeRuntime } from "../fake";
import type { ClaudeRuntime } from "../types";
import { EditorHost } from "./editor";

describe("EditorHost.find", () => {
  it("is the checked host when the runtime has one", async () => {
    const host = await EditorHost.find(createFakeRuntime({ host: {} }), 100);
    expect(host?.mode).toBeNull();
  });

  it("is null when the runtime refuses host", async () => {
    expect(await EditorHost.find(createFakeRuntime(), 100)).toBeNull();
  });

  it("is null when the host does not answer in time", async () => {
    const silent = {
      use: () => new Promise(() => undefined),
    } as unknown as ClaudeRuntime;
    expect(await EditorHost.find(silent, 5)).toBeNull();
  });
});
