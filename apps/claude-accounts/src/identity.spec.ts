import { describe, expect, test } from "bun:test";

import { checkIdentity, duplicateAccounts } from "./identity";

describe("identity check", () => {
  const status = { loggedIn: true, email: "you@example.com" };
  const own = { name: "ultra-a", email: "you@example.com", accountId: "a" };

  test("passes a login on the expected address and its own account", () => {
    expect(
      checkIdentity(status, own, "You@Example.com", [
        { name: "ultra-b", email: "you+b@example.com", accountId: "b" },
      ]),
    ).toEqual({ ok: true });
  });

  test("fails a folder that is logged out", () => {
    const check = checkIdentity(
      { loggedIn: false, email: null },
      own,
      "you@example.com",
      [],
    );
    expect(check.ok ? null : check.reason).toBe("logged-out");
  });

  test("fails a login on another address", () => {
    const check = checkIdentity(status, own, "you+b@example.com", []);
    expect(check.ok ? null : check.reason).toBe("wrong-email");
  });

  test("fails the same account as another folder, by address or by account id", () => {
    const byEmail = checkIdentity(status, own, null, [
      { name: "ultra-b", email: "YOU@example.com", accountId: "b" },
    ]);
    expect(byEmail.ok ? null : byEmail.reason).toBe("same-account");
    const byId = checkIdentity(status, own, null, [
      { name: "ultra-b", email: "you+b@example.com", accountId: "a" },
    ]);
    expect(byId.ok ? null : byId.message).toContain("ultra-b");
  });

  test("lists every pair of folders on one account", () => {
    expect(
      duplicateAccounts([
        { name: "ultra-a", email: "you@example.com", accountId: "a" },
        { name: "ultra-b", email: "you+b@example.com", accountId: "a" },
        { name: "ultra-c", email: "you@example.com", accountId: null },
        { name: "ultra-d", email: null, accountId: null },
      ]),
    ).toEqual([
      ["ultra-a", "ultra-b"],
      ["ultra-a", "ultra-c"],
    ]);
  });
});
