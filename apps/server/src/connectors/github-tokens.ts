import { createPrivateKey, sign } from "node:crypto";
import { z } from "zod/v4";

import { ConnectorFailure, type Credential, type Send } from "./types";
import { Upstream } from "./upstream";

const API = "https://api.github.com";
const MINUTE = 60_000;
/** How long the list of installations is kept, so a new one is seen soon. */
const INSTALLATIONS_FOR = 5 * MINUTE;

const Installations = z.array(
  z.object({ id: z.number(), account: z.object({ login: z.string() }) }),
);
const Token = z.object({ token: z.string(), expires_at: z.string() });

/**
 * Signs in as a GitHub App: a short-lived proof made with the app's private
 * key lists where the app is installed, and gets a token for one of those
 * places. GitHub's tokens last an hour and are kept in memory only.
 */
export class GithubTokens {
  #installations?: { until: number; ids: Map<string, number> };
  readonly #tokens = new Map<number, { until: number; token: string }>();

  constructor(
    private readonly credential: Credential,
    private readonly send: Send,
    private readonly now: () => number = Date.now,
  ) {}

  /** The accounts the app is installed on, in lower case. */
  async owners(): Promise<string[]> {
    return [...(await this.#ids()).keys()];
  }

  /** A read token for one account's repositories. */
  async token(owner: string): Promise<string> {
    const id = (await this.#ids()).get(owner.toLowerCase());
    if (id === undefined)
      throw new ConnectorFailure(
        "connect_in_settings",
        `The GitHub App is not installed on ${owner}.`,
      );
    const kept = this.#tokens.get(id);
    if (kept && this.now() < kept.until) return kept.token;
    const { token, expires_at } = Token.parse(
      await this.#ask(`/app/installations/${id}/access_tokens`, "POST"),
    );
    this.#tokens.set(id, {
      token,
      until: Date.parse(expires_at) - 5 * MINUTE,
    });
    return token;
  }

  /** Reads JSON from GitHub with a token. */
  static read(path: string, token: string, send: Send, method = "GET") {
    return Upstream.json("GitHub", send, `${API}${path}`, {
      method,
      headers: {
        accept: "application/vnd.github+json",
        authorization: `Bearer ${token}`,
        "user-agent": "atlas",
        "x-github-api-version": "2022-11-28",
      },
    });
  }

  async #ids(): Promise<Map<string, number>> {
    if (this.#installations && this.now() < this.#installations.until)
      return this.#installations.ids;
    const list = Installations.parse(
      await this.#ask("/app/installations?per_page=100"),
    );
    const ids = new Map(
      list.map(({ id, account }) => [account.login.toLowerCase(), id]),
    );
    this.#installations = { until: this.now() + INSTALLATIONS_FOR, ids };
    return ids;
  }

  #ask(path: string, method?: string): Promise<unknown> {
    return GithubTokens.read(path, this.#proof(), this.send, method);
  }

  /** The app's proof of who it is: a JSON web token of nine minutes. GitHub allows ten. */
  #proof(): string {
    const seconds = Math.floor(this.now() / 1000);
    const part = (value: object) =>
      Buffer.from(JSON.stringify(value)).toString("base64url");
    const body = `${part({ alg: "RS256", typ: "JWT" })}.${part({
      // A minute back, for a clock that runs ahead of GitHub's.
      iat: seconds - 60,
      exp: seconds + 8 * 60,
      iss: this.credential.clientId,
    })}`;
    const key = GithubTokens.key(this.credential.privateKey ?? "");
    const signature = sign("RSA-SHA256", Buffer.from(body), key);
    return `${body}.${signature.toString("base64url")}`;
  }

  /** The private key from a .pem file's text, also when a one-line box took its line breaks out. */
  static key(text: string) {
    const match =
      /-----BEGIN ((?:RSA )?PRIVATE KEY)-----([A-Za-z0-9+/=\s]+)-----END \1-----/.exec(
        text,
      );
    const [, kind, body = ""] = match ?? [];
    const lines = body.replace(/\s+/g, "").match(/.{1,64}/g) ?? [];
    try {
      return createPrivateKey(
        [`-----BEGIN ${kind}-----`, ...lines, `-----END ${kind}-----`].join(
          "\n",
        ),
      );
    } catch (cause) {
      // biome-ignore lint/style/useErrorCause: ConnectorFailure takes its code first, so the cause is the third argument
      throw new ConnectorFailure(
        "tool_error",
        "the private key is not a whole .pem file",
        { cause },
      );
    }
  }
}
