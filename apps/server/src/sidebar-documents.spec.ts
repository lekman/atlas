import { describe, expect, test } from "bun:test";

import { openDatabase } from "./database";
import { documentRoute } from "./sidebar-documents";

const at = (path: string, method = "GET", body?: unknown) => {
  const url = new URL(
    `http://atlas.test/api/sidebar/doc?path=${encodeURIComponent(path)}`,
  );
  return [
    new Request(url, {
      method,
      ...(body === undefined
        ? {}
        : {
            body: JSON.stringify(body),
            headers: { "content-type": "application/json" },
          }),
    }),
    url,
  ] as const;
};

describe("the document route", () => {
  test("stores, reads and deletes a document, and tells open pages each version", async () => {
    const frames: string[] = [];
    const route = documentRoute(openDatabase(":memory:"), (frame) =>
      frames.push(frame),
    );
    expect(await (await route(...at("prs/kf-1"))).json()).toMatchObject({
      exists: false,
      version: 0,
    });
    await route(...at("prs/kf-1", "PUT", { prs: [7] }));
    expect(await (await route(...at("prs/kf-1"))).json()).toEqual({
      path: "prs/kf-1",
      exists: true,
      data: { prs: [7] },
      version: 1,
    });
    const removed = await route(...at("prs/kf-1", "DELETE"));
    expect(await removed.json()).toEqual({ path: "prs/kf-1", version: 2 });
    expect(frames).toHaveLength(2);
    expect(frames[1]).toContain('"version":2');
  });

  test("refuses a path the sidebar does not store, and another method", async () => {
    const route = documentRoute(openDatabase(":memory:"), () => undefined);
    expect((await route(...at("../etc"))).status).toBe(400);
    expect((await route(...at("board/a", "POST"))).status).toBe(405);
  });
});
