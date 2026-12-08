/**
 * Reads the login a folder holds: from `claude auth status --json` and from
 * the folder's `.claude.json`. Only whether it is logged in, the address
 * and the account id are kept, never a token.
 */

/** The fields `claude auth status --json` gives that are used here. Nothing else is kept. */
export interface AuthStatus {
  loggedIn: boolean;
  email: string | null;
}

/** Reads `claude auth status --json`, keeping only whether it is logged in and the address. */
export function readAuthStatus(text: string): AuthStatus | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: null is the "no answer" that status reports as status-failed and add and login stop on; a throw would end status for every account
  } catch {
    return null;
  }
  if (!body || typeof body !== "object") return null;
  const record = body as Record<string, unknown>;
  if (typeof record.loggedIn !== "boolean") return null;
  return {
    loggedIn: record.loggedIn,
    email:
      record.loggedIn && typeof record.email === "string" ? record.email : null,
  };
}

/**
 * The `oauthAccount` object in a folder's `.claude.json`, or null when it
 * has none. A file that is not JSON is reported on stderr and read as
 * having none, so one damaged folder does not stop the whole command. The
 * file can hold MCP server secrets, and the parser's message quotes the
 * text, so the message is not printed.
 */
function oauthAccount(text: string): Record<string, unknown> | null {
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    console.warn(
      "claude-accounts: a folder's .claude.json is not JSON, so its account id and address are not known",
    );
    return null;
  }
  if (!body || typeof body !== "object") return null;
  const account = (body as { oauthAccount?: unknown }).oauthAccount;
  return account && typeof account === "object"
    ? (account as Record<string, unknown>)
    : null;
}

/** Reads `oauthAccount.accountUuid` from a folder's `.claude.json`, and nothing else. */
export function readAccountId(text: string): string | null {
  const id = oauthAccount(text)?.accountUuid;
  return typeof id === "string" && id ? id : null;
}

/** Reads `oauthAccount.emailAddress` from a folder's `.claude.json`, and nothing else. */
export function readAccountEmail(text: string): string | null {
  const email = oauthAccount(text)?.emailAddress;
  return typeof email === "string" && email ? email : null;
}
