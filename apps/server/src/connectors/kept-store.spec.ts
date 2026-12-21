import { expect, test } from "bun:test";

import { KeptStore } from "./kept-store";
import type { ConnectorId, Credential, CredentialStore } from "./types";

/** A store in memory. */
function memory(): CredentialStore & { items: Map<ConnectorId, Credential> } {
  const items = new Map<ConnectorId, Credential>();
  return {
    items,
    read: async (id) => items.get(id),
    write: async (id, credential) => void items.set(id, credential),
    remove: async (id) => void items.delete(id),
  };
}

test("a kept credential is read from its place, and the others from the Keychain", async () => {
  const saved = memory();
  saved.items.set("monday", { token: "m" });
  saved.items.set("jira", { token: "old" });
  const store = new KeptStore(saved, { jira: async () => ({ token: "j" }) });
  expect(await store.read("jira")).toEqual({ token: "j" });
  expect(await store.read("monday")).toEqual({ token: "m" });
});

test("a kept credential is never written or deleted, and the others are", async () => {
  const saved = memory();
  const store = new KeptStore(saved, { jira: async () => undefined });
  expect(store.write("jira", { token: "x" })).rejects.toThrow("only reads");
  expect(store.remove("jira")).rejects.toThrow("only reads");
  expect(saved.items.has("jira")).toBe(false);
  await store.write("monday", { token: "m" });
  expect(saved.items.get("monday")).toEqual({ token: "m" });
  await store.remove("monday");
  expect(saved.items.has("monday")).toBe(false);
});
