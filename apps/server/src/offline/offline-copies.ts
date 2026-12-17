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

/**
 * Keeps the last good answer of each page and each stored document in the
 * browser, and gives it when the server cannot be reached. The server's
 * own answer always comes first, so a copy never hides a newer one.
 */
export class OfflineCopies {
  constructor(private readonly sources: CopySources) {}

  /** Whether a request is one to keep a copy of. Writes and tool calls never are. */
  static keeps(method: string, url: string, origin: string): boolean {
    const { origin: from, pathname } = new URL(url);
    return method === "GET" && from === origin && KEPT_PATHS.has(pathname);
  }

  /** The server's answer, or the copy when the server fails or takes longer than 4 seconds. */
  async answer(url: string): Promise<Response> {
    const live = this.#live(url);
    const copy = await this.sources.store.match(url);
    if (!copy) return live;
    const server = live.then(
      (response) => (response.status >= 500 ? copy : response),
      () => copy,
    );
    const patience = this.sources.wait(PATIENCE_MILLISECONDS).then(() => copy);
    return Promise.race([server, patience]);
  }

  /** Asks the server, and keeps a good answer. A refusal drops every copy: this browser may no longer read them. */
  async #live(url: string): Promise<Response> {
    const response = await this.sources.fetch(url);
    if (response.ok) await this.sources.store.put(url, response.clone());
    if (response.status === 401 || response.status === 403)
      await this.sources.store.clear();
    return response;
  }
}
