import { describe, expect, test } from "bun:test";

import { hostNetworkRoute } from "./api-network";
import type { HostNetworkStore } from "./host-network";

const lookupNodeName = async (address: string) =>
  address === "100.64.0.1" ? "studio" : undefined;

/** A store in memory that keeps what is recorded. */
function memoryStore() {
  const recorded: string[] = [];
  const store: HostNetworkStore = {
    record: (host) => {
      recorded.push(host);
    },
    list: async () => [],
  };
  return { store, recorded };
}

/** A report with nothing in it, which matches the schema. */
const empty = JSON.stringify({
  collectedAt: "2026-03-12T09:00:00Z",
  localAddresses: [],
  externalAddress: null,
  dns: [],
  wifi: null,
  services: [],
  ports: [],
});

const report = (body: string, type = "application/json") =>
  new Request("http://atlas.test/api/hosts/network", {
    method: "POST",
    headers: { "content-type": type },
    body,
  });

describe("hostNetworkRoute", () => {
  test("answers 404 when network reports are off", async () => {
    const response = await hostNetworkRoute(
      new Request("http://atlas.test/api/hosts/network"),
      undefined,
      { lookupNodeName },
    );
    expect(response.status).toBe(404);
  });

  test("lists hosts with GET, and refuses other methods", async () => {
    const { store } = memoryStore();
    const options = { hostNetwork: store, lookupNodeName };
    const listed = await hostNetworkRoute(
      new Request("http://atlas.test/api/hosts/network"),
      undefined,
      options,
    );
    expect(await listed.json()).toEqual({ hosts: [] });
    const refused = await hostNetworkRoute(
      new Request("http://atlas.test/api/hosts/network", { method: "PUT" }),
      undefined,
      options,
    );
    expect(refused.status).toBe(405);
  });

  test("records a report under the calling node's name", async () => {
    const { store, recorded } = memoryStore();
    const response = await hostNetworkRoute(report(empty), "100.64.0.1", {
      hostNetwork: store,
      lookupNodeName,
    });
    expect(await response.json()).toEqual({ host: "studio", recorded: true });
    expect(recorded).toEqual(["studio"]);
  });

  test("refuses a report that is not JSON, has another shape, or is from an unknown node", async () => {
    const { store, recorded } = memoryStore();
    const options = { hostNetwork: store, lookupNodeName };
    expect(
      (await hostNetworkRoute(report("{not json"), "100.64.0.1", options))
        .status,
    ).toBe(400);
    expect(
      (await hostNetworkRoute(report("{}"), "100.64.0.1", options)).status,
    ).toBe(400);
    const unknown = await hostNetworkRoute(
      report(empty),
      "100.64.0.9",
      options,
    );
    expect(unknown.status).toBe(400);
    expect(recorded).toEqual([]);
  });

  test("refuses a report that is not sent as JSON, so another site cannot post one", async () => {
    const { store, recorded } = memoryStore();
    const response = await hostNetworkRoute(
      report(empty, "text/plain"),
      "100.64.0.1",
      { hostNetwork: store, lookupNodeName },
    );
    expect(response.status).toBe(415);
    expect(recorded).toEqual([]);
  });
});
