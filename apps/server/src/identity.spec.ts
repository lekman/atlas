import { expect, test } from "bun:test";

import { openDatabase } from "./database";
import { bearerToken, callerAddress, identify } from "./identity";
import { issueMachineToken } from "./machines";

const request = (headers: Record<string, string> = {}) =>
  new Request("http://atlas.test/mcp", { headers });

test("reads a bearer token, and nothing from another scheme", () => {
  expect(bearerToken(request({ authorization: "Bearer abc" }))).toBe("abc");
  expect(bearerToken(request({ authorization: "Basic abc" }))).toBeUndefined();
  expect(bearerToken(request())).toBeUndefined();
});

test("a forwarded address counts only on a loopback connection", () => {
  const forwarded = request({ "x-forwarded-for": "100.64.0.1" });
  expect(callerAddress(forwarded, "127.0.0.1")).toBe("100.64.0.1");
  expect(callerAddress(forwarded, "10.0.0.9")).toBe("10.0.0.9");
});

test("a token names its machine, and fails from another node", async () => {
  const database = openDatabase(":memory:");
  const machine = { id: "desk", nodeStableId: "node-1", clients: ["kestrel"] };
  const token = issueMachineToken(database, machine);
  const asked = request({ authorization: `Bearer ${token}` });
  const from = (node: string) =>
    identify(asked, "100.64.0.1", database, async () => node);
  expect(await from("node-1")).toMatchObject({ kind: "machine" });
  await expect(from("node-2")).rejects.toThrow("another machine");
});
