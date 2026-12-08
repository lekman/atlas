import { describe, expect, it, spyOn } from "bun:test";

import {
  devicesFromStatus,
  serveUrlsFromStatus,
  shortName,
  tailscaleDevices,
} from "./tailscale-devices";

describe("tailscale devices", () => {
  it("logs a command that does not print JSON, and finds no devices", async () => {
    const warn = spyOn(console, "warn").mockImplementation(() => undefined);
    try {
      expect(await tailscaleDevices("echo")()).toEqual([]);
      expect(warn.mock.calls.map((call) => String(call[0]))).toContain(
        "echo status --json did not print JSON",
      );
    } finally {
      warn.mockRestore();
    }
  });

  it("names a device by the first label of its MagicDNS name", () => {
    expect(shortName("depot.example.ts.net.")).toBe("depot");
  });

  it("keeps this machine and the peers that report an operating system", () => {
    const devices = devicesFromStatus({
      Self: { ID: "1", DNSName: "depot.example.ts.net.", OS: "macOS" },
      Peer: {
        a: {
          ID: "2",
          DNSName: "phone.example.ts.net.",
          OS: "iOS",
          Online: true,
        },
        b: { ID: "3", DNSName: "exit.example.ts.net." },
      },
    });
    expect(devices.map((d) => [d.name, d.self])).toEqual([
      ["depot", true],
      ["phone", false],
    ]);
  });

  it("lists what this machine serves, with its paths", () => {
    expect(
      serveUrlsFromStatus({
        Web: {
          "depot.example.ts.net:443": { Handlers: { "/": {}, "/atlas": {} } },
        },
      }),
    ).toEqual([
      "https://depot.example.ts.net",
      "https://depot.example.ts.net/atlas",
    ]);
  });
});
