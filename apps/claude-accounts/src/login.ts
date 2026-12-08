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
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved unchanged from accounts.ts; the next commit fixes it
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

/** Reads `oauthAccount.accountUuid` from a folder's `.claude.json`, and nothing else. */
export function readAccountId(text: string): string | null {
  try {
    const body = JSON.parse(text) as {
      oauthAccount?: { accountUuid?: unknown };
    };
    const id = body?.oauthAccount?.accountUuid;
    return typeof id === "string" && id ? id : null;
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved unchanged from accounts.ts; the next commit fixes it
  } catch {
    return null;
  }
}

/** Reads `oauthAccount.emailAddress` from a folder's `.claude.json`, and nothing else. */
export function readAccountEmail(text: string): string | null {
  try {
    const body = JSON.parse(text) as {
      oauthAccount?: { emailAddress?: unknown };
    };
    const email = body?.oauthAccount?.emailAddress;
    return typeof email === "string" && email ? email : null;
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: moved unchanged from accounts.ts; the next commit fixes it
  } catch {
    return null;
  }
}
