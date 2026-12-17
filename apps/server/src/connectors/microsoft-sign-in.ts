import { z } from "zod/v4";

import { MicrosoftTokens } from "./microsoft-tokens";
import {
  ConnectorFailure,
  type Credential,
  type Send,
  type StartedSignIn,
} from "./types";

/** Read the calendar, and stay signed in. Nothing else. */
const SCOPE = "offline_access https://graph.microsoft.com/Calendars.Read";

const Started = z.object({
  device_code: z.string(),
  user_code: z.string(),
  verification_uri: z.url({ protocol: /^https$/ }),
  expires_in: z.number(),
  interval: z.number().default(5),
});
const Tokens = z.object({
  access_token: z.string(),
  refresh_token: z.string(),
  expires_in: z.number(),
});
const Refusal = z.object({ error: z.string() });

/**
 * Signs in with the person's own Entra app and a short code that they type
 * on Microsoft's page, so no password or app secret reaches Atlas. What is
 * saved is the refresh token, which Microsoft renews at each use.
 */
export class MicrosoftSignIn {
  /** Asks for a code. `wait` is given by the specs. */
  static async begin(
    credential: Credential,
    send: Send,
    wait: (milliseconds: number) => Promise<void> = Bun.sleep,
  ): Promise<StartedSignIn> {
    const { ok, body } = await MicrosoftTokens.post(
      credential,
      "devicecode",
      { scope: SCOPE },
      send,
    );
    const started = Started.safeParse(body);
    if (!ok || !started.success)
      throw new ConnectorFailure(
        "tool_error",
        "Microsoft did not accept the tenant and client ID",
      );
    const { data } = started;
    return {
      code: data.user_code,
      url: data.verification_uri,
      finish: (signal) =>
        MicrosoftSignIn.#finish(credential, data, send, wait, signal),
    };
  }

  /** A new access token, how long it lasts, and the credential to save in place of the old one. */
  static async renew(credential: Credential, send: Send) {
    const { ok, body } = await MicrosoftTokens.post(
      credential,
      "token",
      {
        grant_type: "refresh_token",
        refresh_token: credential.refreshToken ?? "",
        scope: SCOPE,
      },
      send,
    );
    const tokens = Tokens.safeParse(body);
    if (!ok || !tokens.success)
      throw new ConnectorFailure(
        "connect_in_settings",
        "Microsoft refused the sign-in. Connect it again in Settings.",
      );
    const { access_token, refresh_token, expires_in } = tokens.data;
    return {
      token: access_token,
      milliseconds: expires_in * 1000,
      renewed: { ...credential, refreshToken: refresh_token },
    };
  }

  /** Asks until the person has typed the code, at the pace Microsoft sets. */
  static async #finish(
    credential: Credential,
    started: z.infer<typeof Started>,
    send: Send,
    wait: (milliseconds: number) => Promise<void>,
    signal: AbortSignal,
  ): Promise<Credential> {
    let { interval } = started;
    for (let waited = 0; waited < started.expires_in; waited += interval) {
      await wait(interval * 1000);
      if (signal.aborted) break;
      const answer = await MicrosoftSignIn.#poll(credential, started, send);
      if (!answer) continue;
      const { ok, body } = answer;
      const tokens = Tokens.safeParse(body);
      if (ok && tokens.success)
        return { ...credential, refreshToken: tokens.data.refresh_token };
      const error = Refusal.safeParse(body).data?.error;
      if (error === "slow_down") interval += 5;
      else if (error === "expired_token") break;
      else if (error !== "authorization_pending")
        throw new ConnectorFailure(
          "tool_error",
          "Microsoft did not complete the sign-in",
        );
    }
    throw new ConnectorFailure("tool_error", "the code ran out, start again");
  }

  /** Asks once whether the person is done. Undefined when Microsoft could not be reached, so the next try can. */
  static async #poll(
    credential: Credential,
    { device_code }: z.infer<typeof Started>,
    send: Send,
  ) {
    const grant_type = "urn:ietf:params:oauth:grant-type:device_code";
    try {
      return await MicrosoftTokens.post(
        credential,
        "token",
        { grant_type, device_code },
        send,
      );
    } catch (error) {
      const passing =
        error instanceof ConnectorFailure &&
        error.code === "server_unavailable";
      if (!passing) throw error;
      console.warn(
        "Microsoft could not be asked about a sign-in, trying again",
      );
      return undefined;
    }
  }
}
