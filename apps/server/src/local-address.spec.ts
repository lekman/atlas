import { expect, test } from "bun:test";

import { openDatabase } from "./database";
import { LocalAddress } from "./local-address";
import { issueMachineToken, revokeMachine } from "./machines";

const here = "10.0.0.9";

function setUp(clients = ["kestrel"], nodeStableId = `local:${here}`) {
  const database = openDatabase(":memory:");
  const token = issueMachineToken(database, {
    id: "desk",
    nodeStableId,
    clients,
  });
  const local = new LocalAddress(database, async () => new Response("served"));
  const ask = async (
    path: string,
    from = here,
    bearer: string | null = token,
  ) => {
    const headers: Record<string, string> = {
      "tailscale-user-login": "someone@example.com",
      "x-forwarded-for": here,
      ...(bearer && { authorization: `Bearer ${bearer}` }),
    };
    const url = `https://10.0.0.5:7443${path}`;
    const request = new Request(url, { method: "POST", headers });
    return (await local.answer(request, from)).status;
  };
  return { database, ask };
}

test("serves /mcp to the machine the token was issued for, and nothing else", async () => {
  const { database, ask } = setUp();
  expect(await ask("/mcp")).toBe(200);
  for (const path of ["/", "/api/agents", "/console", "/api/health"])
    expect(await ask(path)).toBe(404);
  expect(await ask("/mcp", "10.0.0.8")).toBe(401);
  expect(await ask("/mcp", here, null)).toBe(401);
  expect(await ask("/mcp", here, "atlas_wrong")).toBe(401);
  revokeMachine(database, "desk");
  expect(await ask("/mcp")).toBe(401);
});

test("a token for every client, or for a tailnet machine, is refused", async () => {
  expect(await setUp(["*"]).ask("/mcp")).toBe(401);
  expect(await setUp(["kestrel"], "node-1").ask("/mcp")).toBe(401);
});

test("a local network address is its own node, and others are looked up", async () => {
  const lookup = LocalAddress.lookup(async () => "node-1");
  expect(await lookup(here)).toBe(`local:${here}`);
  expect(await lookup("100.64.0.1")).toBe("node-1");
  expect(await lookup("172.32.0.1")).toBe("node-1");
  expect(LocalAddress.node(`local:${here}`)).toBe(`local:${here}`);
  expect(LocalAddress.node("local:100.64.0.1")).toBeUndefined();
  expect(LocalAddress.node("mini")).toBeUndefined();
});

test("the setting is off by default, and refuses an open address or a missing file", () => {
  const files = {
    ATLAS_LOCAL_CERTIFICATE: "/certificate.pem",
    ATLAS_LOCAL_KEY: "/key.pem",
  };
  const read = (ATLAS_LOCAL_ADDRESS: string, more = files) =>
    LocalAddress.read({ ATLAS_LOCAL_ADDRESS, ...more });
  expect(LocalAddress.read({})).toBeUndefined();
  expect(read("10.0.0.5:7443")).toEqual({
    hostname: "10.0.0.5",
    port: 7443,
    certificateFile: "/certificate.pem",
    keyFile: "/key.pem",
  });
  for (const wrong of ["0.0.0.0:7443", "10.0.0.5", "203.0.113.5:7443"])
    expect(() => read(wrong)).toThrow("private address");
  expect(() =>
    LocalAddress.read({ ATLAS_LOCAL_ADDRESS: "10.0.0.5:7443" }),
  ).toThrow("ATLAS_LOCAL_CERTIFICATE");
});
