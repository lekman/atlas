import { z } from "zod/v4";

import { MicrosoftSignIn } from "./microsoft-sign-in";
import {
  type Connector,
  ConnectorFailure,
  type Credential,
  type Send,
} from "./types";
import { Upstream } from "./upstream";

const NAME = "Microsoft 365";
const GRAPH = "https://graph.microsoft.com/v1.0/me";
const MINUTE = 60_000;

const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
/** The arguments of `outlook_calendar_search` that Atlas sends. The days are the server's own. */
const Arguments = z.object({
  afterDateTime: day,
  beforeDateTime: day,
  limit: z.number().int().min(1).max(100).default(25),
});
const Owner = z.object({ owner: z.object({ address: z.string() }) });
const Events = z.object({ value: z.array(z.unknown()) });

/** The calendar of a Microsoft 365 account, read through the person's own app. */
export class Microsoft365 implements Connector {
  readonly id = "microsoft-365";
  readonly name = NAME;
  readonly serves = NAME;
  readonly fields = [
    { name: "tenant", label: "Tenant ID", secret: false },
    { name: "clientId", label: "The app's client ID", secret: false },
  ];
  /** The last access token, with the refresh token it belongs to. */
  #kept?: { refreshToken: string | undefined; token: string; until: number };

  begin(credential: Credential, send: Send) {
    return MicrosoftSignIn.begin(credential, send);
  }

  async check(credential: Credential, send: Send): Promise<string> {
    const { token } = await MicrosoftSignIn.renew(credential, send);
    const answer = await this.#read("/calendar?$select=owner", token, send);
    return Owner.safeParse(answer).data?.owner.address ?? "your account";
  }

  async call(
    tool: string,
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
    save: (renewed: Credential) => Promise<void>,
  ): Promise<unknown> {
    if (tool !== "outlook_calendar_search") return undefined;
    const parsed = Arguments.safeParse(args);
    if (!parsed.success)
      throw new ConnectorFailure("tool_error", "the days are not set");
    const { afterDateTime, beforeDateTime, limit } = parsed.data;
    const query = new URLSearchParams({
      startDateTime: new Date(`${afterDateTime}T00:00:00`).toISOString(),
      endDateTime: new Date(`${beforeDateTime}T00:00:00`).toISOString(),
      $select:
        "id,subject,start,end,isAllDay,isCancelled,location,webLink,attendees",
      $orderby: "start/dateTime",
      $top: String(limit),
    });
    const token = await this.#token(credential, send, save);
    const answer = Events.safeParse(
      await this.#read(`/calendarView?${query}`, token, send),
    );
    if (!answer.success)
      throw new ConnectorFailure(
        "tool_error",
        "Microsoft 365 could not answer the question",
      );
    return { value: answer.data.value };
  }

  #read(path: string, token: string, send: Send): Promise<unknown> {
    // An event for a whole day starts at midnight here only when asked for in this time zone.
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions();
    return Upstream.json(NAME, send, `${GRAPH}${path}`, {
      headers: {
        authorization: `Bearer ${token}`,
        prefer: `outlook.timezone="${timeZone}"`,
      },
    });
  }

  async #token(
    credential: Credential,
    send: Send,
    save: (renewed: Credential) => Promise<void>,
  ): Promise<string> {
    const kept = this.#kept;
    if (
      kept?.refreshToken === credential.refreshToken &&
      kept &&
      Date.now() < kept.until
    )
      return kept.token;
    const { token, milliseconds, renewed } = await MicrosoftSignIn.renew(
      credential,
      send,
    );
    this.#kept = {
      refreshToken: renewed.refreshToken,
      token,
      until: Date.now() + milliseconds - 5 * MINUTE,
    };
    await save(renewed);
    return token;
  }
}
