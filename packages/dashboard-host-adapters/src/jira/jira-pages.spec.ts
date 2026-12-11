import { afterAll, describe, expect, test } from "bun:test";
import { JiraPages } from "./jira-pages";

const server = Bun.serve({
  port: 0,
  hostname: "127.0.0.1",
  fetch: (request) =>
    request.url.endsWith("/refused")
      ? new Response("no", { status: 401 })
      : Response.json({
          issues: [],
          authorization: request.headers.get("authorization"),
        }),
});
afterAll(() => server.stop(true));

describe("JiraPages", () => {
  test("answers with the status and the body", async () => {
    const page = await JiraPages.fetch(
      `http://127.0.0.1:${server.port}/search`,
      { Authorization: "Basic abc" },
      5,
    );
    expect(page.status).toBe(200);
    expect(JSON.parse(page.body)).toEqual({
      issues: [],
      authorization: "Basic abc",
    });
    expect(
      (await JiraPages.fetch(`http://127.0.0.1:${server.port}/refused`, {}, 5))
        .status,
    ).toBe(401);
  });

  test("names a site that is not there as URLError", async () => {
    await expect(
      JiraPages.fetch("http://127.0.0.1:1/search", {}, 5),
    ).rejects.toMatchObject({ name: "URLError" });
  });
});
