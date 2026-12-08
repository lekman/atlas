import { describe, expect, test } from "bun:test";

import { readAccountId, readAuthStatus } from "./login";

describe("auth status", () => {
  test("keeps only whether it is logged in and the address", () => {
    expect(
      readAuthStatus(
        JSON.stringify({
          loggedIn: true,
          email: "you@example.com",
          orgId: "organisation",
          subscriptionType: "max",
        }),
      ),
    ).toEqual({ loggedIn: true, email: "you@example.com" });
    expect(
      readAuthStatus(JSON.stringify({ loggedIn: false, authMethod: "none" })),
    ).toEqual({ loggedIn: false, email: null });
    expect(readAuthStatus("not json")).toBeNull();
    expect(
      readAuthStatus(JSON.stringify({ email: "you@example.com" })),
    ).toBeNull();
  });

  test("reads the account id from oauthAccount and nothing else", () => {
    expect(
      readAccountId(
        JSON.stringify({ oauthAccount: { accountUuid: "account-1" } }),
      ),
    ).toBe("account-1");
    expect(readAccountId(JSON.stringify({}))).toBeNull();
    expect(readAccountId("{")).toBeNull();
  });
});
