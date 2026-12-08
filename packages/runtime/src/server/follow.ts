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

/** The followers of stored documents, and the version last seen of each. */
export class DocFollowers {
  readonly #options: FollowOptions;
  readonly #followers = new Map<string, Set<DocListener>>();
  readonly #versions = new Map<string, number>();
  #stream: ServerStream | null = null;
  #streamTried = false;
  #poller: ReturnType<typeof setInterval> | null = null;

  constructor(options: FollowOptions) {
    this.#options = options;
  }

  /** Follows `path` for `onNext`, and starts listening for changes. */
  add(path: string, onNext: DocListener): void {
    let set = this.#followers.get(path);
    if (!set) this.#followers.set(path, (set = new Set()));
    set.add(onNext);
    this.#listen();
  }

  /** True while `onNext` follows `path`. */
  has(path: string, onNext: DocListener): boolean {
    return this.#followers.get(path)?.has(onNext) === true;
  }

  /** Stops `onNext` following `path`; with no one left, stops listening. */
  remove(path: string, onNext: DocListener): void {
    this.#followers.get(path)?.delete(onNext);
    this.#quietWhenUnfollowed();
  }

  /** Records the version of `path` the page has seen. */
  saw(path: string, version: number): void {
    this.#versions.set(path, version);
  }

  /** Tells everyone following `path` its new state. */
  tell(path: string, exists: boolean, data: unknown): void {
    for (const follower of [...(this.#followers.get(path) ?? [])])
      follower(ServerDocs.snapshot(path, exists, data));
  }

  /**
   * Delivers a new follower's first read. A read newer than the version seen
   * goes to every follower, one that matches it goes to the new follower
   * alone, and an older one goes to no one: the follower was already told
   * of the newer write.
   */
  first(path: string, onNext: DocListener, answer: StoredAnswer): void {
    if (!this.has(path, onNext)) return;
    const seen = this.#versions.get(path);
    if (seen !== undefined && answer.version < seen) return;
    if (seen !== undefined && answer.version > seen) {
      this.saw(path, answer.version);
      this.tell(path, answer.exists, answer.data);
      return;
    }
    this.saw(path, answer.version);
    onNext(ServerDocs.snapshot(path, answer.exists, answer.data));
  }

  /** Reads a followed document and tells its followers when it is newer than the version seen. */
  async refresh(path: string, newer?: number): Promise<void> {
    if (!this.#followers.get(path)?.size) return;
    const seen = this.#versions.get(path);
    if (newer !== undefined && seen !== undefined && newer <= seen) return;
    try {
      const answer = await this.#options.read(path);
      const now = this.#versions.get(path);
      if (now !== undefined && answer.version <= now) return;
      this.#versions.set(path, answer.version);
      this.tell(path, answer.exists, answer.data);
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
