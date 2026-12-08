import { describe, expect, it } from "bun:test";

import { createFakeRuntime } from "../fake";
import { Requests } from "./requests";

const refused = () =>
  // biome-ignore lint/nursery/usePromiseRejectErrors: a runtime rejects with a plain RuntimeError object (packages/runtime/src/types.ts), and this test copies it
  Promise.reject({ code: "not_granted", message: "no" });

describe("Requests.call", () => {
  it("returns the tool's data", async () => {
    const fake = createFakeRuntime({
      tools: { "s/t": () => ({ payload: 3 }) },
    });
    expect(await Requests.call(fake.use("mcp"), "s", "t", null)).toBe(3);
  });

  it("rejects with a RuntimeError", async () => {
    await expect(Requests.call(refused(), "s", "t", null)).rejects.toEqual({
      code: "not_granted",
      message: "no",
    });
    const fake = createFakeRuntime();
    await expect(
      Requests.call(fake.use("mcp"), "s", "t", null),
    ).rejects.toEqual({ code: "not_in_manifest" });
  });
});

describe("Requests on stored documents", () => {
  it("writes, reads and removes a document", async () => {
    const fake = createFakeRuntime();
    await Requests.write(fake.use("db"), "board/x", { n: 1 });
    expect(await Requests.read(fake.use("db"), "board/x")).toEqual({ n: 1 });
    await Requests.remove(fake.use("db"), "board/x");
    expect(await Requests.read(fake.use("db"), "board/x")).toBeUndefined();
  });

  it("rejects each with a RuntimeError", async () => {
    const error = { code: "not_granted", message: "no" };
    await expect(Requests.read(refused(), "board/x")).rejects.toEqual(error);
    await expect(Requests.write(refused(), "board/x", 1)).rejects.toEqual(
      error,
    );
    await expect(Requests.remove(refused(), "board/x")).rejects.toEqual(error);
  });
});
