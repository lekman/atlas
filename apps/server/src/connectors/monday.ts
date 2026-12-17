import { z } from "zod/v4";

import { MondayItems } from "./monday-items";
import {
  type Connector,
  ConnectorFailure,
  type Credential,
  type Send,
} from "./types";
import { Upstream } from "./upstream";

const NAME = "monday.com";
const URL = "https://api.monday.com/v2";

const Failed = z.object({ errors: z.array(z.unknown()).min(1) });
const Me = z.object({ data: z.object({ me: z.object({ name: z.string() }) }) });

/** monday.com with a personal API token. */
export class Monday implements Connector {
  readonly id = "monday";
  readonly name = NAME;
  readonly serves = NAME;
  readonly fields = [{ name: "token", label: "API token", secret: true }];

  async check(credential: Credential, send: Send): Promise<string> {
    const json = await this.#ask(
      { query: "{ me { name } }" },
      credential,
      send,
    );
    const me = Me.safeParse(json);
    if (!me.success) throw Monday.#unexpected();
    return me.data.data.me.name;
  }

  async call(
    tool: string,
    args: Record<string, unknown>,
    credential: Credential,
    send: Send,
  ): Promise<unknown> {
    if (tool !== "get_board_items_page") return undefined;
    const request = MondayItems.request(args);
    if (!request)
      throw new ConnectorFailure("tool_error", "the board is not set");
    const answer = MondayItems.answer(
      await this.#ask(request, credential, send),
    );
    if (!answer) throw Monday.#unexpected();
    return answer;
  }

  /** Monday can answer in part, with the failures beside the data. Only a whole answer counts. */
  async #ask(
    body: object,
    credential: Credential,
    send: Send,
  ): Promise<unknown> {
    const answer = await Upstream.json(NAME, send, URL, {
      method: "POST",
      headers: {
        authorization: credential.token ?? "",
        "api-version": "2026-10",
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
    if (Failed.safeParse(answer).success) throw Monday.#unexpected();
    return answer;
  }

  /** Monday reports a failed query with status 200, and its message can repeat the query. */
  static #unexpected() {
    return new ConnectorFailure(
      "tool_error",
      `${NAME} could not answer the question`,
    );
  }
}
