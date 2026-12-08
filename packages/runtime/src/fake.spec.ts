import { describe, expect, it } from "bun:test";

import { createFakeRuntime, FakeRuntimes } from "./fake";

describe("FakeRuntimes.create", () => {
  it("is the function importers know as createFakeRuntime", () => {
    expect(createFakeRuntime).toBe(FakeRuntimes.create);
  });

  it("serves mcp and db, and refuses host without host options", async () => {
    const fake = createFakeRuntime();
    expect(await fake.use("mcp")).toHaveProperty("callTool");
    expect(await fake.use("db")).toHaveProperty("doc");
    await expect(fake.use("host")).rejects.toEqual({ code: "not_granted" });
  });

  it("serves host when asked to act as VS Code", async () => {
    const fake = createFakeRuntime({ host: {} });
    const host = await fake.use("host");
    await host.openDetails("db:2");
    expect(fake.opened).toEqual(["db:2"]);
  });

  it("starts the store with copies of the given documents", async () => {
    const start = { n: 1 };
    const fake = createFakeRuntime({ docs: { "board/x": start } });
    start.n = 2;
    expect(fake.docs.get("board/x")).toEqual({ n: 1 });
    const db = await fake.use("db");
    expect((await db.doc("board/x").get()).data()).toEqual({ n: 1 });
  });

  it("records calls and takes new handlers through setTool", async () => {
    const fake = createFakeRuntime({ tools: { "s/a": () => "a" } });
    fake.setTool("s", "b", () => "b");
    const mcp = await fake.use("mcp");
    expect(await mcp.callTool("s", "a")).toBe("a");
    expect(await mcp.callTool("s", "b")).toBe("b");
    expect(fake.calls.map((c) => c.tool)).toEqual(["a", "b"]);
  });
});
