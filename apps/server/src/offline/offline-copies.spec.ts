import { describe, expect, test } from "bun:test";

import { type CopyStore, OfflineCopies } from "./offline-copies";

const page = "https://atlas.test/console";
const never = new Promise<never>(() => undefined);

/** Copies over a server the test answers for, and a wait that never ends unless `late`. */
function setUp(
  answers: (() => Promise<Response>)[],
  late = false,
  broken: Partial<CopyStore> = {},
) {
  const kept = new Map<string, Response>();
  const copies = new OfflineCopies({
    fetch: () => answers.shift()?.() ?? never,
    store: {
      match: async (url) => kept.get(url)?.clone(),
      put: async (url, response) => void kept.set(url, response),
      clear: async () => kept.clear(),
      ...broken,
    },
    wait: () => (late ? Promise.resolve() : never),
  });
  return { copies, kept };
}
const says =
  (text: string, status = 200) =>
  () =>
    Promise.resolve(new Response(text, { status }));
const gone = () => Promise.reject(new TypeError("no network"));
const read = async (copies: OfflineCopies) =>
  (await copies.answer(page).response).text();
const full = () => Promise.reject(new Error("QuotaExceededError"));

describe("offline copies", () => {
  test("gives the server's answer, and the last good one once the server is gone", async () => {
    const { copies } = setUp([says("first"), says("second"), gone]);
    expect(await read(copies)).toBe("first");
    expect(await read(copies)).toBe("second");
    expect(await read(copies)).toBe("second");
  });

  test("gives the copy when the server fails behind its proxy, and never keeps the failure", async () => {
    const { copies } = setUp([says("good"), says("bad gateway", 502), gone]);
    await read(copies);
    expect(await read(copies)).toBe("good");
    expect(await read(copies)).toBe("good");
  });

  test("gives the copy when the server is too slow", async () => {
    const { copies, kept } = setUp([], true);
    kept.set(page, new Response("kept"));
    expect(await read(copies)).toBe("kept");
  });

  test("a refusal is passed on and drops every copy", async () => {
    const { copies, kept } = setUp([says("good"), says("no", 401)]);
    await read(copies);
    const { response, finished } = copies.answer(page);
    expect((await response).status).toBe(401);
    await finished;
    expect(kept.size).toBe(0);
  });

  test("an answer that comes after the copy was shown is still kept", async () => {
    const slow = Promise.withResolvers<Response>();
    const { copies, kept } = setUp([() => slow.promise], true);
    kept.set(page, new Response("old"));
    const { response, finished } = copies.answer(page);
    expect(await (await response).text()).toBe("old");
    slow.resolve(new Response("new"));
    await finished;
    expect(await kept.get(page)?.text()).toBe("new");
  });

  test("a request from before a refusal neither shows a copy nor brings one back", async () => {
    const early = Promise.withResolvers<Response>();
    const failing = Promise.withResolvers<Response>();
    const { copies, kept } = setUp([
      says("good"),
      () => early.promise,
      () => failing.promise,
      says("no", 403),
    ]);
    await copies.answer(page).finished;
    const before = copies.answer(page);
    const beforeToo = copies.answer(page);
    await copies.answer(page).finished;
    early.resolve(new Response("private"));
    await before.finished;
    expect(kept.size).toBe(0);
    failing.reject(new TypeError("no network"));
    expect(beforeToo.response).rejects.toThrow("no network");
  });

  test("storage that fails never stops the server's answer", async () => {
    const broken = { match: full, put: full, clear: full };
    const { copies } = setUp([says("good"), says("no", 401)], false, broken);
    expect(await read(copies)).toBe("good");
    expect(await read(copies)).toBe("no");
  });

  test("a new copy that does not fit leaves the server's answer, not the old copy", async () => {
    const { copies, kept } = setUp([says("new")], false, { put: full });
    kept.set(page, new Response("old"));
    expect(await read(copies)).toBe("new");
  });

  test("without a copy, the failure is passed on", () => {
    expect(read(setUp([gone]).copies)).rejects.toThrow("no network");
  });

  test("keeps the pages and stored documents, and no write, tool call or other site", () => {
    const keeps = (method: string, url: string) =>
      OfflineCopies.keeps(method, url, "https://atlas.test");
    expect(keeps("GET", page)).toBe(true);
    expect(keeps("GET", "https://atlas.test/api/sidebar/doc?path=a")).toBe(
      true,
    );
    expect(keeps("PUT", "https://atlas.test/api/sidebar/doc?path=a")).toBe(
      false,
    );
    expect(keeps("GET", "https://atlas.test/api/stream")).toBe(false);
    expect(keeps("GET", "https://other.test/console")).toBe(false);
  });
});
