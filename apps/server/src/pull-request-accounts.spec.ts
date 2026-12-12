import { describe, expect, it } from "bun:test";

import { PullRequestAccounts } from "./pull-request-accounts";

const file = JSON.stringify({
  intervalSeconds: 60,
  accounts: [
    { login: "yard-reader", owners: ["halcyon-labs", "Kestrel-Freight"] },
    { login: "second-reader", owners: ["kestrel-freight", "larchwood"] },
  ],
});

describe("PullRequestAccounts", () => {
  it("lists each owner once, read by the first account that names it", () => {
    const known = PullRequestAccounts.read("/config.json", () => file);
    expect(known.owners).toEqual([
      "halcyon-labs",
      "Kestrel-Freight",
      "larchwood",
    ]);
    expect(known.loginOf("KESTREL-freight")).toBe("yard-reader");
    expect(known.loginOf("larchwood")).toBe("second-reader");
    expect(known.loginOf("meridian")).toBeNull();
  });

  it("knows no owner when the file is missing or not gh-events' shape", () => {
    const missing = PullRequestAccounts.read("/none", () => {
      throw new Error("ENOENT");
    });
    expect(missing.owners).toEqual([]);
    expect(PullRequestAccounts.read("/x", () => "not json").owners).toEqual([]);
    expect(
      PullRequestAccounts.read("/x", () => '{"accounts": 3}').owners,
    ).toEqual([]);
  });
});
