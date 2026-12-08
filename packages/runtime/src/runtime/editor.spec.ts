import { describe, expect, it, spyOn } from "bun:test";

import { createFakeRuntime } from "../fake";
import type { ClaudeRuntime } from "../types";
import { EditorHost } from "./editor";

describe("EditorHost.find", () => {
  it("is the checked host when the runtime has one", async () => {
    const host = await EditorHost.find(createFakeRuntime({ host: {} }), 100);
    expect(host?.mode).toBeNull();
  });

  it("is null without a log when the runtime refuses host", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(await EditorHost.find(createFakeRuntime(), 100)).toBeNull();
      expect(warn).not.toHaveBeenCalled();
    } finally {
      warn.mockRestore();
    }
  });

  it("is null and logs the error when the host fails another way", async () => {
    const broken = {
      // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
      use: () => Promise.reject({ code: "upstream_error", message: "down" }),
    } as unknown as ClaudeRuntime;
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(await EditorHost.find(broken, 100)).toBeNull();
      expect(warn).toHaveBeenCalledWith(
        "runtime: the editor host failed, so the page has none",
        { code: "upstream_error", message: "down" },
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("is null when the host does not answer in time", async () => {
    const silent = {
      use: () => new Promise(() => undefined),
    } as unknown as ClaudeRuntime;
    expect(await EditorHost.find(silent, 5)).toBeNull();
  });
});
