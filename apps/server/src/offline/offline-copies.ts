/** How long a page waits for the server when there is a copy to show. */
const PATIENCE_MILLISECONDS = 4000;

/** The pages that open without the server, and the route of the copies their panels show. */
const KEPT_PATHS = new Set(["/console", "/sidebar", "/api/sidebar/doc"]);

/** The part of the browser's `Cache` this uses. */
export interface CopyStore {
  match(url: string): Promise<Response | undefined>;
  put(url: string, response: Response): Promise<void>;
  clear(): Promise<void>;
}

/** What the copies need from the browser. */
export interface CopySources {
  fetch(url: string): Promise<Response>;
  store: CopyStore;
  wait(milliseconds: number): Promise<void>;
}

/** An answer on its way to the page, and the work that goes on after it. */
export interface CopyAnswer {
  response: Promise<Response>;
  /** Settles once the server has answered and its copy is kept or dropped. Never rejects. */
  finished: Promise<void>;
}

/**
 * Keeps the last good answer of each page and each stored document in the
 * browser, and gives it when the server cannot be reached. The server's
 * own answer always comes first, so a copy never hides a newer one, and
 * trouble with the browser's storage never stops it.
 */
export class OfflineCopies {
  /** How many times the server has refused this browser. A request from before a refusal may no longer use a copy or keep one. */
  #refusals = 0;
  /** The storage work in order, so a copy being kept cannot outlive a refusal's clear. */
  #queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly sources: CopySources) {}

  /** Whether a request is one to keep a copy of. Writes and tool calls never are. */
  static keeps(method: string, url: string, origin: string): boolean {
    const { origin: from, pathname } = new URL(url);
    return method === "GET" && from === origin && KEPT_PATHS.has(pathname);
  }

  /** The server's answer, or the copy when the server fails or takes longer than 4 seconds. */
  answer(url: string): CopyAnswer {
    const refusals = this.#refusals;
    const live = this.sources.fetch(url);
    // First in line, so it copies the body before the page reads it.
    const finished = live.then(
      (response) => this.#keep(url, response, refusals),
      () => undefined,
    );
    return { response: this.#first(url, live, refusals), finished };
  }

  #first(
    url: string,
    live: Promise<Response>,
    refusals: number,
  ): Promise<Response> {
    const found = this.#inTurn(() => this.sources.store.match(url));
    const copy = async () => {
      const kept = await found;
      return this.#refusals === refusals ? kept : undefined;
    };
    const server = live.then(
      async (response) =>
        response.status >= 500 ? ((await copy()) ?? response) : response,
      async (error: unknown) => {
        const kept = await copy();
        if (kept) return kept;
        throw error;
      },
    );
    const patience = this.sources
      .wait(PATIENCE_MILLISECONDS)
      .then(copy)
      .then((kept) => kept ?? server);
    return Promise.race([server, patience]);
  }

  /** Keeps a good answer. A refusal drops every copy: this browser may no longer read them. */
  async #keep(
    url: string,
    response: Response,
    refusals: number,
  ): Promise<void> {
    const { store } = this.sources;
    if (response.status === 401 || response.status === 403) {
      this.#refusals += 1;
      await this.#inTurn(() => store.clear());
    } else if (response.ok) {
      const copy = response.clone();
      await this.#inTurn(async () => {
        if (this.#refusals === refusals) await store.put(url, copy);
      });
    }
  }

  /** Does storage work after the work before it. A failure, such as full storage, is logged and gives nothing. */
  #inTurn<T>(work: () => Promise<T>): Promise<T | undefined> {
    const turn = this.#queue.then(work).catch((error: unknown) => {
      console.warn("Offline copies could not use the storage", error);
      return undefined;
    });
    this.#queue = turn;
    return turn;
  }
}
