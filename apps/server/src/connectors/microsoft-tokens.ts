import { ConnectorFailure, type Credential, type Send } from "./types";
import { Upstream } from "./upstream";

/** The addresses where Microsoft gives out codes and tokens, one set for each tenant. */
export class MicrosoftTokens {
  /** Posts to the tenant's `devicecode` or `token` address, as the person's own app. */
  static async post(
    credential: Credential,
    path: "devicecode" | "token",
    fields: Record<string, string>,
    send: Send,
  ): Promise<{ ok: boolean; body: unknown }> {
    const { tenant = "", clientId = "" } = credential;
    // The tenant becomes part of the address, so it may hold nothing else.
    if (!/^[\w-]+(\.[\w-]+)*$/.test(tenant))
      throw new ConnectorFailure(
        "tool_error",
        "the tenant must be its ID or a name such as example.com",
      );
    return Upstream.form(
      "Microsoft",
      send,
      `https://login.microsoftonline.com/${tenant}/oauth2/v2.0/${path}`,
      { client_id: clientId, ...fields },
    );
  }
}
