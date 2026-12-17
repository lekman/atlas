import { describe, expect, test } from "bun:test";

import { OfflineCopies } from "./offline-copies";

const page = "https://atlas.test/console";
const never = new Promise<never>(() => undefined);

/** Copies over a server the test answers for, and a wait that never ends unless `late`. */
function setUp(answers: (() => Promise<Response>)[], late = false) {
  const kept = new Map<string, Response>();
  const copies = new OfflineCopies({
    fetch: () => answers.shift()?.() ?? never,
    store: {
      match: async (url) => kept.get(url)?.clone(),
      put: async (url, response) => void kept.set(url, response),
      clear: async () => kept.clear(),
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
  (await copies.answer(page)).text();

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
    expect((await copies.answer(page)).status).toBe(401);
    expect(kept.size).toBe(0);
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
