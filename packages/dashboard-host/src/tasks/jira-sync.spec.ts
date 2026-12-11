import { describe, expect, test } from "bun:test";
import { JiraSync } from "./jira-sync";
import type { JiraFetch } from "./types";

const now = new Date("2026-12-11T09:30:15.250Z");
const configuration = {
  site: "https://halcyon.example/",
  email: "ops@halcyon.example",
  token: "secret",
};
const issue = (key: string) => ({ key, fields: { summary: key } });

describe("JiraSync", () => {
  test("needs an email and a token", async () => {
    const read = await JiraSync.read(
      { site: "https://x" },
      async () => ({ status: 200, body: "{}" }),
      now,
    );
    expect(read).toEqual({
      syncedAt: "2026-12-11T09:30:15+00:00",
      ok: false,
      items: [],
      error: "not_configured",
    });
  });

  test("follows nextPageToken, with the query and the basic sign-in", async () => {
    const asked: string[] = [];
    const fetchPage: JiraFetch = async (url, headers, timeout) => {
      asked.push(url);
      expect(headers).toEqual({
        Authorization: `Basic ${btoa("ops@halcyon.example:secret")}`,
        Accept: "application/json",
      });
      expect(timeout).toBe(60);
      const body =
        asked.length === 1
          ? { issues: [issue("HAL-1")], nextPageToken: "p 2" }
          : { issues: [issue("HAL-2")], isLast: true };
      return { status: 200, body: JSON.stringify(body) };
    };
    const read = await JiraSync.read(configuration, fetchPage, now);
    expect(read.ok).toBe(true);
    expect((read.items as { key: string }[]).map((item) => item.key)).toEqual([
      "HAL-1",
      "HAL-2",
    ]);
    expect(asked[0]).toBe(
      "https://halcyon.example/rest/api/3/search/jql?jql=assignee+%3D+currentUser%28%29+AND+statusCategory+%21%3D+Done+ORDER+BY+updated+DESC&fields=summary%2Cstatus%2Cpriority%2Cissuetype%2Cduedate%2Cupdated%2Cparent&maxResults=100",
    );
    expect(asked[1]).toEndWith("&maxResults=100&nextPageToken=p+2");
    expect(Object.keys(read)).toEqual(["syncedAt", "ok", "items"]);
  });

  test("stops after five pages", async () => {
    let calls = 0;
    const fetchPage: JiraFetch = async () => {
      calls++;
      return {
        status: 200,
        body: JSON.stringify({
          issues: [issue(`HAL-${calls}`)],
          nextPageToken: "more",
        }),
      };
    };
    expect(
      ((await JiraSync.read(configuration, fetchPage, now)).items as unknown[])
        .length,
    ).toBe(5);
    expect(calls).toBe(5);
  });

  test("names a failure as the Python script did, with no items", async () => {
    const refused = await JiraSync.read(
      configuration,
      async () => ({ status: 401, body: "" }),
      now,
    );
    expect(refused).toMatchObject({ ok: false, items: [], error: "http_401" });
    const garbled = await JiraSync.read(
      configuration,
      async () => ({ status: 200, body: "<html>" }),
      now,
    );
    expect(garbled.error).toBe("JSONDecodeError");
    const offline = await JiraSync.read(
      configuration,
      async () => {
        throw Object.assign(new Error("no route"), { name: "URLError" });
      },
      now,
    );
    expect(offline.error).toBe("URLError");
    const broken = await JiraSync.read(
      configuration,
      async () => ({ status: 200, body: '{"issues": [{}]}' }),
      now,
    );
    expect(broken.error).toBe("KeyError");
  });

  test("stops without a site, as the script did", async () => {
    await expect(
      JiraSync.read(
        { email: "a", token: "b" },
        async () => ({ status: 200, body: "{}" }),
        now,
      ),
    ).rejects.toThrow("'site'");
  });
});

describe("JiraSync on a long site", () => {
  test("takes the slashes off the end of a site in one pass", async () => {
    const asked: string[] = [];
    const site = `https://halcyon.example${"/".repeat(50_000)}x`;
    const start = performance.now();
    await JiraSync.read(
      { ...configuration, site },
      async (url) => {
        asked.push(url);
        return { status: 200, body: '{"issues": []}' };
      },
      now,
    );
    expect(performance.now() - start).toBeLessThan(200);
    expect(asked[0]).toStartWith(`${site}/rest/`);
  });
});
