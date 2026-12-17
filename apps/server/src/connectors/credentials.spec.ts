import { expect, test } from "bun:test";

import { Credentials } from "./credentials";
import { MemoryStore } from "./tests/memory-store";
import type { Credential } from "./types";

/** A store whose first read waits until the test lets it go. */
class SlowStore extends MemoryStore {
  readonly gate = Promise.withResolvers<void>();

  override async read(id: "monday"): Promise<Credential | undefined> {
    const found = await super.read(id);
    await this.gate.promise;
    return found;
  }
}

test("a read that is under way cannot bring back a deleted or replaced credential", async () => {
  const changes = [
    { change: (c: Credentials) => c.remove("monday"), after: undefined },
    {
      change: (c: Credentials) => c.write("monday", { token: "new" }),
      after: { token: "new" },
    },
  ];
  for (const { change, after } of changes) {
    const store = new SlowStore();
    store.saved.set("monday", { token: "old" });
    const credentials = new Credentials(store);
    const early = credentials.read("monday");
    // The read has started and waits in the store before the change is asked for.
    await Bun.sleep(0);
    const changed = change(credentials);
    store.gate.resolve();
    await early;
    await changed;
    expect(await credentials.read("monday")).toEqual(after);
  }
});

test("after a write that fails once it saved, the store is asked again", async () => {
  class Unsure extends MemoryStore {
    override async write(id: "monday", credential: Credential) {
      await super.write(id, credential);
      if (credential.token === "new") throw new Error("not confirmed");
    }
  }
  const credentials = new Credentials(new Unsure());
  await credentials.write("monday", { token: "old" });
  await credentials
    .write("monday", { token: "new" })
    .catch((error: Error) => expect(error.message).toBe("not confirmed"));
  expect(await credentials.read("monday")).toEqual({ token: "new" });
});

test("a renewed credential replaces the one it came from, and no other", async () => {
  const store = new MemoryStore();
  const credentials = new Credentials(store);
  const used = { token: "old" };
  await credentials.write("monday", used);
  await credentials.renew("monday", used, { token: "renewed" });
  expect(store.saved.get("monday")).toEqual({ token: "renewed" });
  await credentials.renew("monday", used, { token: "late" });
  expect(await credentials.read("monday")).toEqual({ token: "renewed" });
});

test("a write given up while it waits for its turn saves nothing", async () => {
  const store = new SlowStore();
  const credentials = new Credentials(store);
  const early = credentials.read("monday");
  const stop = new AbortController();
  const write = credentials.write("monday", { token: "a" }, stop.signal);
  stop.abort();
  store.gate.resolve();
  await Promise.all([early, write]);
  expect(store.saved.size).toBe(0);
});
