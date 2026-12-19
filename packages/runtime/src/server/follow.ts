// biome-ignore-all lint/correctness/noVoidTypeReturn: baseline in architecture.json
// biome-ignore-all lint/suspicious/noAssignInExpressions: baseline in architecture.json
/**
 * Who follows each stored document, and how the page learns that one
 * changed: the server's event stream says so; without a stream the page
 * polls.
 */
import { ServerDocs } from "./docs";
import type {
  DocListener,
  FollowOptions,
  ServerStream,
  StoredAnswer,
} from "./types";

/** Followers of stored documents, whether each had a report, and each document's newest state. */
export class DocFollowers {
  readonly #options: FollowOptions;
  readonly #followers = new Map<string, Map<DocListener, boolean>>();
  readonly #latest = new Map<string, StoredAnswer>();
  #stream: ServerStream | null = null;
  #streamTried = false;
  #poller: ReturnType<typeof setInterval> | null = null;

  constructor(options: FollowOptions) {
    this.#options = options;
  }

  /** Follows `path` for `onNext`, and starts listening for changes. */
  add(path: string, onNext: DocListener): void {
    let set = this.#followers.get(path);
    if (!set) this.#followers.set(path, (set = new Map()));
    if (!set.has(onNext)) set.set(onNext, false);
    this.#listen();
  }

  /** True while `onNext` follows `path`. */
  has(path: string, onNext: DocListener): boolean {
    return this.#followers.get(path)?.has(onNext) === true;
  }

  /**
   * Stops `onNext` following `path`. With no one left on `path` its newest
   * state is dropped; with no one left at all, the page stops listening.
   */
  remove(path: string, onNext: DocListener): void {
    const set = this.#followers.get(path);
    set?.delete(onNext);
    if (!set?.size) this.#latest.delete(path);
    this.#quietWhenUnfollowed();
  }

  /**
   * Records `answer` as the newest state of a followed `path` and tells every
   * follower, `head` first when given.
   */
  wrote(path: string, answer: StoredAnswer, head?: DocListener): void {
    const set = this.#followers.get(path);
    if (!set?.size) return;
    this.#latest.set(path, answer);
    const rest = [...set.keys()].filter((follower) => follower !== head);
    const order = head && set.has(head) ? [head, ...rest] : rest;
    for (const follower of order) {
      if (set.has(follower)) set.set(follower, true);
      follower(ServerDocs.snapshot(path, answer.exists, answer.data));
    }
  }

  /**
   * Delivers a new follower's first read. A read newer than the page's
   * newest state goes to every follower, the new one first. Otherwise the
   * new follower gets the page's newest state, once, unless a write already
   * told it.
   */
  first(path: string, onNext: DocListener, answer: StoredAnswer): void {
    const set = this.#followers.get(path);
    if (!set?.has(onNext)) return;
    const latest = this.#latest.get(path);
    if (!latest || answer.version > latest.version)
      return this.wrote(path, answer, onNext);
    if (set.get(onNext)) return;
    set.set(onNext, true);
    onNext(ServerDocs.snapshot(path, latest.exists, latest.data));
  }

  /**
   * Reads a followed document and tells its followers when it changed. After
   * a change event (`newer` given) only a newer read counts. A poll or a
   * reconnect takes any other version, so a page recovers when the server's
   * store was replaced and its versions started again.
   */
  async refresh(path: string, newer?: number): Promise<void> {
    if (!this.#followers.get(path)?.size) return;
    const seen = this.#latest.get(path)?.version;
    if (newer !== undefined && seen !== undefined && newer <= seen) return;
    try {
      const answer = await this.#options.read(path);
      const now = this.#latest.get(path)?.version;
      if (now !== undefined) {
        if (answer.version === now) return;
        if (newer !== undefined && answer.version < now) return;
      }
      this.wrote(path, answer);
    } catch {
      // The next event or poll reads it again.
    }
  }

  /** Reads every followed document again. */
  refreshAll(): void {
    for (const path of this.#followers.keys()) void this.refresh(path);
  }

  #listen(): void {
    if (this.#streamTried) return;
    this.#streamTried = true;
    const stream = this.#options.openStream(`${this.#options.base}/api/stream`);
    this.#stream = stream;
    if (stream) {
      stream.addEventListener("sidebar-doc", (event) => {
        try {
          const { path, version } = JSON.parse(event.data ?? "") as {
            path?: unknown;
            version?: unknown;
          };
          if (typeof path === "string" && typeof version === "number")
            void this.refresh(path, version);
        } catch {
          // Not a document event this page understands.
        }
      });
      // A reconnect may have missed changes: read everything followed.
      stream.addEventListener("open", () => this.refreshAll());
      return;
    }
    this.#poller = setInterval(
      () => this.refreshAll(),
      this.#options.pollMilliseconds,
    );
  }

  #quietWhenUnfollowed(): void {
    if ([...this.#followers.values()].some((set) => set.size)) return;
    this.#stream?.close();
    this.#stream = null;
    this.#streamTried = false;
    if (this.#poller) clearInterval(this.#poller);
    this.#poller = null;
  }
}
