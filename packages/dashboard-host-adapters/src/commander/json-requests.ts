// biome-ignore-all lint/plugin/@lekman/biome-config/no-requests: baseline in architecture.json
/** What a server answered: its status, its headers with names in lower case, and its body. */
export interface Reply {
  status: number;
  statusText: string;
  headers: Record<string, string>;
  body: Uint8Array;
}

/** The request never got an answer: no connection, a timeout, or a body cut off. */
export class NoAnswer extends Error {
  /** The error's kind, for logs. */
  override readonly name: string = "NoAnswer";
}

/** The bytes Python's `bytes.strip()` takes off: ASCII whitespace. */
const BLANK = new Set([0x20, 0x09, 0x0a, 0x0d, 0x0b, 0x0c]);

/**
 * HTTP requests with a JSON answer, as the Python host made them with
 * urllib: a timeout, an error for any status outside 200 to 299, and the
 * body as bytes for the caller to read.
 */
export class JsonRequests {
  /** Sends a request. Rejects with `NoAnswer` when no full answer came back in time. */
  static async send(
    url: string,
    init: { method: string; headers: Record<string, string>; body?: string },
    timeoutSeconds: number,
  ): Promise<Reply> {
    try {
      const response = await fetch(url, {
        ...init,
        signal: AbortSignal.timeout(timeoutSeconds * 1000),
      });
      const body = new Uint8Array(await response.arrayBuffer());
      const headers: Record<string, string> = {};
      response.headers.forEach((value, name) => {
        headers[name.toLowerCase()] = value;
      });
      return {
        status: response.status,
        statusText: response.statusText,
        headers,
        body,
      };
    } catch (error) {
      throw new NoAnswer(
        error instanceof Error ? error.message : String(error),
        {
          cause: error,
        },
      );
    }
  }

  /** Whether urllib would have raised HTTPError for the status. */
  static refused(reply: Reply): boolean {
    return reply.status < 200 || reply.status > 299;
  }

  /** Whether the body is only whitespace (`not raw.strip()`). */
  static blank(body: Uint8Array): boolean {
    return body.every((byte) => BLANK.has(byte));
  }

  /** The body as JSON; rejects when it is not UTF-8 or not JSON. */
  static json(body: Uint8Array): unknown {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(body);
    return JSON.parse(text);
  }

  /** The body as JSON, or `empty` when there is no body (`json.loads(raw or b"{}")`). */
  static jsonOr(body: Uint8Array, empty: unknown): unknown {
    return body.length ? JsonRequests.json(body) : empty;
  }
}
