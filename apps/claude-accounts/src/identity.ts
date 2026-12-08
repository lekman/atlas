/**
 * Whether a folder's login is the account it should be, and which folders
 * are signed in to the same account.
 */
import type { AuthStatus } from "./login";

/** Who a folder is signed in as. */
export interface Identity {
  name: string;
  email: string | null;
  accountId: string | null;
}

/** The result of `checkIdentity`: ok, or why the login is not the account it should be. */
export type IdentityCheck =
  | { ok: true }
  | {
      ok: false;
      reason: "logged-out" | "wrong-email" | "same-account";
      message: string;
    };

const sameEmail = (left: string | null, right: string | null) =>
  !!left && !!right && left.toLowerCase() === right.toLowerCase();

/**
 * Whether a folder's login is the account it should be: logged in, with
 * the expected address when one is given, and not the same account (by
 * address or account id) as any other folder.
 */
export function checkIdentity(
  status: AuthStatus,
  own: Identity,
  expectedEmail: string | null,
  others: readonly Identity[],
): IdentityCheck {
  if (!status.loggedIn)
    return {
      ok: false,
      reason: "logged-out",
      message: `${own.name} is not logged in`,
    };
  if (expectedEmail && !sameEmail(status.email, expectedEmail))
    return {
      ok: false,
      reason: "wrong-email",
      message: `${own.name} is logged in as ${status.email ?? "an unknown address"}, not ${expectedEmail}`,
    };
  const clash = others.find(
    (other) =>
      other.name !== own.name &&
      (sameEmail(other.email, status.email) ||
        (!!own.accountId && other.accountId === own.accountId)),
  );
  if (clash)
    return {
      ok: false,
      reason: "same-account",
      message: `${own.name} is logged in to the same account as ${clash.name}; use a different account for each folder`,
    };
  return { ok: true };
}

/** Every pair of folders signed in to one account, by address or account id. */
export function duplicateAccounts(
  identities: readonly Identity[],
): Array<[string, string]> {
  const pairs: Array<[string, string]> = [];
  identities.forEach((left, index) => {
    for (const right of identities.slice(index + 1))
      if (
        sameEmail(left.email, right.email) ||
        (!!left.accountId && left.accountId === right.accountId)
      )
        pairs.push([left.name, right.name]);
  });
  return pairs;
}
