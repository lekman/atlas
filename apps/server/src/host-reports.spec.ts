import { describe, expect, it } from "bun:test";

import { HostReports } from "./host-reports";

const report = {
  collectedAt: "2026-03-12T09:00:00Z",
  localAddresses: [{ interface: "en0", address: "192.0.2.10" }],
  externalAddress: null,
  dns: ["192.0.2.1"],
  wifi: null,
  services: [],
  ports: [],
};

describe("HostReports.parse", () => {
  it("reads the map by host name", () => {
    const text = JSON.stringify({
      hosts: { depot: { reportedAt: "2026-03-12T09:01:00Z", report } },
    });
    expect(Object.keys(HostReports.parse(text).hosts)).toEqual(["depot"]);
  });

  it("takes the reports from the console's list, never a list position as a name", () => {
    const text = JSON.stringify({
      hosts: [
        {
          host: "depot",
          reportedAt: "2026-03-12T09:01:00Z",
          report,
          tailscale: null,
        },
        { host: "phone", reportedAt: null, report: null, tailscale: null },
      ],
    });
    expect(HostReports.parse(text).hosts).toEqual({
      depot: { reportedAt: "2026-03-12T09:01:00Z", report },
    });
  });

  it("gives no hosts for nothing, broken text or entries that do not parse", () => {
    expect(HostReports.parse(null).hosts).toEqual({});
    expect(HostReports.parse("{").hosts).toEqual({});
    expect(HostReports.parse('{"hosts":{"depot":{"report":1}}}').hosts).toEqual(
      {},
    );
  });
});
