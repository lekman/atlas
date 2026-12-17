import { expect, test } from "bun:test";

import { ConnectorService } from "./connector-service";
import { Monday } from "./monday";
import { MemoryStore } from "./tests/memory-store";
import type { Send } from "./types";

const monday = new Monday();
const robin: Send = async () =>
  Response.json({ data: { me: { name: "Robin" }, boards: [] } });

function setUp(send = robin) {
  const store = new MemoryStore();
  return { store, service: new ConnectorService([monday], store, send) };
}

test("a credential is saved once the service accepts it, and never listed", async () => {
  const { service, store } = setUp();
  expect((await service.list())[0]?.connected).toBe(false);
  expect(await service.connect(monday, { token: " abc ", other: "x" })).toBe(
    "Robin",
  );
  expect(store.saved.get("monday")).toEqual({ token: "abc" });
  const listed = await service.list();
  expect(listed[0]?.connected).toBe(true);
  expect(JSON.stringify(listed)).not.toContain("abc");
});

test("a refused or missing value leaves the saved one as it was", async () => {
  const { service, store } = setUp(
    async () => new Response("", { status: 401 }),
  );
  store.saved.set("monday", { token: "old" });
  expect(service.connect(monday, { token: "new" })).rejects.toThrow("refused");
  expect(service.connect(monday, { token: " " })).rejects.toThrow("missing");
  expect(store.saved.get("monday")).toEqual({ token: "old" });
});

test("a call reads the credential once, and asks for one when there is none", async () => {
  const { service, store } = setUp();
  const call = () =>
    service.call("monday.com", "get_board_items_page", { boardId: 1 });
  expect(call()).rejects.toThrow("Connect monday.com in Settings.");
  await call().catch(() => undefined);
  store.saved.set("monday", { token: "abc" });
  store.reads = 0;
  await call();
  await call();
  expect(store.reads).toBe(1);
  await service.disconnect(monday);
  expect(call()).rejects.toThrow("in Settings");
});
