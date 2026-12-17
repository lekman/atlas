import { expect, test } from "bun:test";

import { ConnectorClient } from "./connector-client";

function setUp(body: unknown, status = 200) {
  const sent: [string, string | undefined, unknown][] = [];
  const client = new ConnectorClient((async (
    url: string,
    init?: RequestInit,
  ) => {
    sent.push([url, init?.method, init?.body]);
    return Response.json(body, { status });
  }) as typeof fetch);
  return { client, sent };
}

test("signs in with the typed values and names the account", async () => {
  const { client, sent } = setUp({ connected: true, account: "Robin" });
  expect(await client.connect("monday", { token: "t" })).toBe("Robin");
  await client.cancel("monday");
  await client.disconnect("monday");
  expect(sent).toEqual([
    ["/api/connectors/monday", "PUT", '{"token":"t"}'],
    ["/api/connectors/monday?waiting", "DELETE", undefined],
    ["/api/connectors/monday", "DELETE", undefined],
  ]);
});

test("a sign-in that waits for the reader has no account yet", async () => {
  const { client } = setUp({ connected: false, confirm: { code: "A" } });
  expect(await client.connect("microsoft-365", {})).toBeNull();
});

test("a refusal carries the server's reason", () => {
  const { client } = setUp({ error: "the site must be one" }, 502);
  expect(client.connect("jira", {})).rejects.toThrow("the site must be one");
  expect(setUp(null, 500).client.list()).rejects.toThrow("status 500");
});

test("a server without connectors lists none", async () => {
  expect(await setUp({ error: "no route" }, 404).client.list()).toEqual([]);
  expect(await setUp([]).client.list()).toEqual([]);
});
