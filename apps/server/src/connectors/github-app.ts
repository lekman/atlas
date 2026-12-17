import { GithubIssues } from "./github-issues";
import { GithubTokens } from "./github-tokens";
import {
  type Connector,
  ConnectorFailure,
  type ConnectorId,
  type Credential,
  type Send,
} from "./types";

const NAME = "GitHub";

/**
 * GitHub through an app of the person's own, which reads only what it was
 * given where it is installed. There is one of these for each GitHub
 * account, and a call goes to the one installed on the repository's owner.
 */
export class GithubApp implements Connector {
  readonly serves = NAME;
  readonly fields = [
    { name: "login", label: "Your GitHub user name", secret: false },
    { name: "clientId", label: "The app's client ID", secret: false },
    {
      name: "privateKey",
      label: "Private key, the whole .pem file",
      secret: true,
    },
  ];
  /** The sign-in in use, with its tokens. A new credential starts a new one. */
  #signedIn?: { credential: Credential; tokens: GithubTokens };

  constructor(
    readonly id: ConnectorId,
    readonly name: string,
  ) {}

  async check(credential: Credential, send: Send): Promise<string> {
    const owners = await new GithubTokens(credential, send).owners();
    if (owners.length === 0)
      throw new ConnectorFailure(
        "tool_error",
        "the key works, but the app is not installed anywhere yet",
      );
    return `the app installed on ${owners.join(", ")}`;
  }

  async reaches(
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<boolean> {
    const { owner } = args;
    if (typeof owner !== "string") return true;
    const owners = await this.#tokens(credential, send).owners();
    return owners.includes(owner.toLowerCase());
  }

  async call(
    tool: string,
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<unknown> {
    // An app is not a person, so whose issues are "mine" comes from Settings.
    if (tool === "get_me") return { login: credential.login };
    if (tool !== "list_issues") return undefined;
    const path = GithubIssues.path(args);
    if (!path)
      throw new ConnectorFailure("tool_error", "the repository is not set");
    const token = await this.#tokens(credential, send).token(
      String(args.owner),
    );
    const answer = GithubIssues.answer(
      await GithubTokens.read(path, token, send),
    );
    if (!answer)
      throw new ConnectorFailure(
        "tool_error",
        "GitHub could not answer the question",
      );
    return answer;
  }

  #tokens(credential: Credential, send: Send): GithubTokens {
    if (this.#signedIn?.credential !== credential)
      this.#signedIn = {
        credential,
        tokens: new GithubTokens(credential, send),
      };
    return this.#signedIn.tokens;
  }
}
