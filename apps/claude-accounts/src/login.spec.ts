import { afterAll, describe, expect, spyOn, test } from "bun:test";

import { readAccountEmail, readAccountId, readAuthStatus } from "./login";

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
    expect(readAccountId("null")).toBeNull();
  });

  test("reads the address from oauthAccount and nothing else", () => {
    expect(
      readAccountEmail(
        JSON.stringify({ oauthAccount: { emailAddress: "you@example.com" } }),
      ),
    ).toBe("you@example.com");
    expect(
      readAccountEmail(JSON.stringify({ oauthAccount: { emailAddress: "" } })),
    ).toBeNull();
  });
});

describe("a .claude.json that is not JSON", () => {
  const warn = spyOn(console, "warn").mockImplementation(() => undefined);
  afterAll(() => warn.mockRestore());

  test("is read as no account, with a warning that quotes none of the file", () => {
    expect(readAccountId('{"secret": sk-example')).toBeNull();
    expect(readAccountEmail("{")).toBeNull();
    expect(warn).toHaveBeenCalledTimes(2);
    expect(String(warn.mock.calls[0]?.[0])).toContain(
      ".claude.json is not JSON",
    );
    expect(String(warn.mock.calls[0]?.[0])).not.toContain("sk-example");
  });
});
