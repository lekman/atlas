import { JiraSignIn } from "@atlas/keychain";
import { z } from "zod/v4";

import {
  type Connector,
  ConnectorFailure,
  type Credential,
  type CredentialField,
  type Send,
} from "./types";
import { Upstream } from "./upstream";

const NAME = "Jira";

const Myself = z.object({ displayName: z.string() });

/**
 * Jira Cloud with an account's API token, which the owner keeps in 1Password
 * and Atlas only reads; the site and email are in a file on the Mac. It has no tools of its own: the Refresh sync reads
 * the same item.
 */
export class Jira implements Connector {
  readonly id = "jira";
  readonly name = NAME;
  readonly fields: CredentialField[] = [];
  readonly keptIn = JiraSignIn.describe();

  async check(credential: Credential, send: Send): Promise<string> {
    const { site = "", email = "", token = "" } = credential;
    // The token goes to this address, so only Atlassian's own is accepted.
    if (!/^https:\/\/[a-z0-9-]+\.atlassian\.net$/.test(site))
      throw new ConnectorFailure(
        "tool_error",
        "the site must be https://<name>.atlassian.net",
      );
    const login = Buffer.from(`${email}:${token}`).toString("base64");
    const json = await Upstream.json(NAME, send, `${site}/rest/api/3/myself`, {
      headers: { authorization: `Basic ${login}`, accept: "application/json" },
    });
    const myself = Myself.safeParse(json);
    if (!myself.success)
      throw new ConnectorFailure("tool_error", "Jira named no account");
    return myself.data.displayName;
  }
}
