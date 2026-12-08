/**
 * Steps 2 and 3 of `add`, and all of `login`: sign a folder in when it
 * needs it, then check that it landed on the address asked for and on an
 * account no other folder uses. A login that fails the check is undone.
 */
import { checkIdentity, readAccountId, type Identity } from "./accounts";
import { authStatus, folderFile, identityOf, interactive } from "./claude";
import { Stop } from "./stop";

/** Signs a folder in when needed, checks who it is, and says what happened in one line. */
export function signIn(
  name: string,
  folder: string,
  expectedEmail: string | null,
  others: readonly { name: string; directory: string }[],
  force: boolean,
): string {
  const before = authStatus(folder);
  const already =
    !force &&
    before?.loggedIn &&
    expectedEmail &&
    before.email?.toLowerCase() === expectedEmail.toLowerCase();
  if (!force && before?.loggedIn && !already)
    throw new Stop(
      `${folder} is signed in as another address. Run CLAUDE_CONFIG_DIR=${folder} claude auth logout, then run add again.`,
    );
  let signedIn = false;
  if (!already) {
    const code = interactive(folder, [
      "auth",
      "login",
      "--claudeai",
      ...(expectedEmail ? ["--email", expectedEmail] : []),
    ]);
    if (code !== 0)
      throw new Stop(
        `The login for ${name} did not finish. Run the command again.`,
      );
    signedIn = true;
  }
  const status = authStatus(folder);
  if (!status)
    throw new Stop(`claude auth status gave no answer for ${folder}.`);
  const text = folderFile(folder);
  const own: Identity = {
    name,
    email: status.email,
    accountId: text ? readAccountId(text) : null,
  };
  const identities = others
    .filter((other) => other.name !== name)
    .map((other) => identityOf(other.name, other.directory));
  const check = checkIdentity(status, own, expectedEmail, identities);
  if (!check.ok) {
    if (signedIn && status.loggedIn) {
      if (interactive(folder, ["auth", "logout"]) !== 0)
        throw new Stop(
          `${check.message}. The logout failed, so the folder is still signed in. Run CLAUDE_CONFIG_DIR=${folder} claude auth logout.`,
        );
      throw new Stop(`${check.message}. The login was undone.`);
    }
    throw new Stop(`${check.message}.`);
  }
  return signedIn
    ? `logged in as ${status.email}`
    : `already logged in as ${status.email}`;
}
