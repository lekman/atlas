import { expect, test } from "bun:test";

import type { Caller } from "../identity";
import { ConnectorRoutes } from "./connector-routes";
import { ConnectorService } from "./connector-service";
import { Jira } from "./jira";
import { Monday } from "./monday";
import { MemoryStore } from "./tests/memory-store";

const person: Caller = { kind: "person", login: "robin@halcyon.example" };

function setUp(account = { data: { me: { name: "Robin" }, boards: [] } }) {
  const store = new MemoryStore();
  const service = new ConnectorService(
    [new Monday(), new Jira()],
    store,
    async () => Response.json(account),
  );
  const routes = new ConnectorRoutes(service);
  const ask = async (
    method: string,
    path: string,
    {
      body,
      caller = person,
      site = "same-origin",
    }: { body?: unknown; caller?: Caller; site?: string } = {},
  ) => {
    const url = `http://atlas.test/api/connectors${path}`;
    const request = new Request(url, {
      method,
      headers: { "content-type": "application/json", "sec-fetch-site": site },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
    const answer = await routes.handle(request, new URL(url), caller);
    return { status: answer?.status, text: (await answer?.text()) ?? "" };
  };
  return { ask, routes, store };
}

test("a person connects, sees it listed and disconnects, and no answer holds the token", async () => {
  const { ask, store } = setUp();
  const connected = await ask("PUT", "/monday", { body: { token: "abc" } });
  expect(JSON.parse(connected.text)).toEqual({
    connected: true,
    account: "Robin",
  });
  const listed = await ask("GET", "");
  expect(listed.text).toContain('"connected":true');
  expect(connected.text + listed.text).not.toContain("abc");
  expect((await ask("DELETE", "/monday")).status).toBe(200);
  expect(store.saved.size).toBe(0);
});

test("a machine, an unnamed caller and another site cannot change a sign-in", async () => {
  const { ask, store } = setUp();
  const body = { token: "abc" };
  const machine = { kind: "machine", machine: {} } as unknown as Caller;
  const tries = [
    { body, caller: machine },
    { body, caller: { kind: "anonymous" } as Caller },
    { body, site: "cross-site" },
  ];
  for (const options of tries)
    expect((await ask("PUT", "/monday", options)).status).toBe(403);
  expect(store.saved.size).toBe(0);
});

test("a page calls a tool by the connector's name", async () => {
  const { ask, store } = setUp();
  const path = "/monday.com/get_board_items_page";
  const refused = await ask("POST", path, { body: { boardId: 1 } });
  expect(JSON.parse(refused.text)).toEqual({
    code: "connect_in_settings",
    error: "Connect monday.com in Settings.",
  });
  store.saved.set("monday", { token: "abc" });
  const answered = await ask("POST", path, { body: { boardId: 1 } });
  expect(JSON.parse(answered.text).payload.items).toEqual([]);
});

test("what does not exist, or is asked wrongly, is refused", async () => {
  const { ask, routes, store } = setUp();
  store.saved.set("monday", { token: "abc" });
  store.saved.set("jira", { token: "abc" });
  expect((await ask("PUT", "/other", { body: {} })).status).toBe(404);
  expect((await ask("POST", "/jira/search", { body: {} })).status).toBe(404);
  expect((await ask("POST", "")).status).toBe(405);
  expect((await ask("GET", "/monday")).status).toBe(405);
  expect((await ask("GET", "/monday/x")).status).toBe(405);
  expect((await ask("PUT", "/monday", { body: [] })).status).toBe(400);
  const elsewhere = new URL("http://atlas.test/api/agents");
  expect(
    await routes.handle(new Request(elsewhere), elsewhere, person),
  ).toBeUndefined();
});

test("a Keychain fault is a plain refusal", async () => {
  const { ask, store } = setUp();
  store.write = () => Promise.reject(new Error("abc"));
  const answer = await ask("PUT", "/monday", { body: { token: "abc" } });
  expect(answer.status).toBe(500);
  expect(answer.text).not.toContain("abc");
});

test("giving up a sign-in that waits keeps the saved one", async () => {
  const { ask, store } = setUp();
  store.saved.set("monday", { token: "abc" });
  expect((await ask("DELETE", "/monday?waiting")).status).toBe(200);
  expect(store.saved.size).toBe(1);
  expect((await ask("DELETE", "/monday")).status).toBe(200);
  expect(store.saved.size).toBe(0);
});
