import { expect, test } from "bun:test";

import { Credentials } from "./credentials";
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
  await expect(store.write("jira", { token: "x" })).rejects.toThrow(
    "only reads",
  );
  await expect(store.remove("jira")).rejects.toThrow("only reads");
  expect(saved.items.has("jira")).toBe(false);
  await store.write("monday", { token: "m" });
  expect(saved.items.get("monday")).toEqual({ token: "m" });
  await store.remove("monday");
  expect(saved.items.has("monday")).toBe(false);
});

test("a kept credential that cannot be read counts as none, and the others still read", async () => {
  const saved = memory();
  saved.items.set("monday", { token: "m" });
  const store = new KeptStore(saved, {
    jira: async () => {
      throw new Error("1Password could not be read");
    },
  });
  expect(await store.read("jira")).toBeUndefined();
  expect(await store.read("monday")).toEqual({ token: "m" });
});

test("a kept credential is read again each time, and so a changed key counts at once", async () => {
  let key = "first";
  const store = new KeptStore(memory(), { jira: async () => ({ token: key }) });
  const credentials = new Credentials(store);
  expect(await credentials.read("jira")).toEqual({ token: "first" });
  key = "rotated";
  expect(await credentials.read("jira")).toEqual({ token: "rotated" });
  expect(store.live("jira")).toBe(true);
  expect(store.live("monday")).toBe(false);
});
