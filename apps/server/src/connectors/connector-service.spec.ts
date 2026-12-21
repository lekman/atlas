// biome-ignore-all lint/plugin/@lekman/biome-config/promise-catch-fallback: baseline in architecture.json
import { expect, test } from "bun:test";

import { ConnectorService } from "./connector-service";
import { Monday } from "./monday";
import { MemoryStore } from "./tests/memory-store";
import type { Connector, Credential, Send } from "./types";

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
  await expect(service.connect(monday, { token: "new" })).rejects.toThrow(
    "refused",
  );
  await expect(service.connect(monday, { token: " " })).rejects.toThrow(
    "missing",
  );
  expect(store.saved.get("monday")).toEqual({ token: "old" });
});

test("a call reads the credential once, and asks for one when there is none", async () => {
  const { service, store } = setUp();
  const call = () =>
    service.call("monday.com", "get_board_items_page", { boardId: 1 });
  await expect(call()).rejects.toThrow("Connect monday.com in Settings.");
  await call().catch(() => undefined);
  store.saved.set("monday", { token: "abc" });
  store.reads = 0;
  await call();
  await call();
  expect(store.reads).toBe(1);
  await service.disconnect(monday);
  await expect(call()).rejects.toThrow("in Settings");
});

test("a sign-in that waits for the person is listed with its code, then saved and renewed", async () => {
  const store = new MemoryStore();
  const person = Promise.withResolvers<Credential>();
  const step = { code: "HALC7YON", url: "https://login.example/device" };
  const office: Connector = {
    id: "microsoft-365",
    name: "Microsoft 365",
    serves: "Microsoft 365",
    fields: [],
    begin: async () => ({ ...step, finish: () => person.promise }),
    check: async () => "Robin",
    call: async (_tool, _args, { key }, _send, save) => {
      await save({ key: `${key}+` });
      return key;
    },
  };
  const service = new ConnectorService([office], store, robin);
  expect(await service.connect(office, {})).toEqual(step);
  expect((await service.list())[0]).toMatchObject({
    connected: false,
    confirm: step,
  });
  person.resolve({ key: "a" });
  await Bun.sleep(0);
  expect((await service.list())[0]?.connected).toBe(true);
  expect(await service.call("Microsoft 365", "any", {})).toBe("a");
  expect(await service.call("Microsoft 365", "any", {})).toBe("a+");
  expect(store.saved.get("microsoft-365")).toEqual({ key: "a++" });
});

test("giving up while the service is still checking saves nothing", async () => {
  const store = new MemoryStore();
  const checking = Promise.withResolvers<string>();
  const office: Connector = {
    id: "microsoft-365",
    name: "Microsoft 365",
    fields: [],
    begin: async () => ({
      code: "HALC7YON",
      url: "https://login.example/device",
      finish: async () => ({ key: "a" }),
    }),
    check: () => checking.promise,
  };
  const service = new ConnectorService([office], store, robin);
  await service.connect(office, {});
  await Bun.sleep(0);
  await service.disconnect(office);
  checking.resolve("Robin");
  await Bun.sleep(0);
  expect(store.saved.size).toBe(0);
});

test("a credential kept outside Atlas is listed with its place, and Settings cannot change it", async () => {
  const store = new MemoryStore();
  store.saved.set("jira", { site: "s", email: "e", token: "secret" });
  const kept: Connector = {
    id: "jira",
    name: "Jira",
    fields: [],
    keptIn: "1Password, vault Agents",
    check: async () => "Robin",
  };
  const service = new ConnectorService([kept], store, robin);
  const [listed] = await service.list();
  expect(listed).toMatchObject({
    connected: true,
    keptIn: "1Password, vault Agents",
  });
  expect(JSON.stringify(listed)).not.toContain("secret");
  await expect(service.connect(kept, {})).rejects.toThrow("Change it there");
  await expect(service.disconnect(kept)).rejects.toThrow("Change it there");
  expect(store.saved.has("jira")).toBe(true);
});
