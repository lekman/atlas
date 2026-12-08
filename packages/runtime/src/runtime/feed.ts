/** A tool watched live, with a stored copy for devices that cannot reach it. */
import type { RuntimeError } from "../types";
import { ErrorText } from "./error-text";
import type { FeedOptions, FeedSource, FeedState } from "./types";

/**
 * One feed: it follows the stored copy and watches the tool, stores each
 * live answer whose signature differs from the stored copy's, and tells
 * `onState` what it knows after each change. A write that fails is logged,
 * and the next answer writes again. An error that means the connector is
 * unusable here drops the live data; any other error keeps it as last
 * known.
 */
export class Feed<T> {
  readonly #source: FeedSource;
  readonly #now: () => Date;
  readonly #options: FeedOptions<T>;
  readonly #onState: (state: FeedState<T>) => void;
  readonly #signature: (data: T) => string;
  readonly #state: FeedState<T> = {
    live: null,
    liveAt: null,
    stored: null,
    error: null,
  };
  /** The signature of the stored copy, as last written or read; null when there is none. */
  #written: string | null = null;
  /** How many writes of the stored copy have not settled yet. */
  #writing = 0;

  /** A feed that reads through `source`; `Feed.start` builds and starts one. */
  constructor(
    source: FeedSource,
    now: () => Date,
    options: FeedOptions<T>,
    onState: (state: FeedState<T>) => void,
  ) {
    this.#source = source;
    this.#now = now;
    this.#options = options;
    this.#onState = onState;
    this.#signature = options.signature ?? ((data: T) => JSON.stringify(data));
  }

  /** Starts a feed; the returned function stops it. */
  static start<T>(
    source: FeedSource,
    now: () => Date,
    options: FeedOptions<T>,
    onState: (state: FeedState<T>) => void,
  ): () => void {
    return new Feed(source, now, options, onState).#begin();
  }

  #begin(): () => void {
    const options = this.#options;
    const stops: Array<() => void> = [];
    if (options.path) {
      stops.push(
        this.#source.subscribe(options.path, (doc) => this.#stored(doc)),
      );
    }
    stops.push(
      this.#source.watch(
        options.server,
        options.tool,
        options.args ?? null,
        {
          onData: (raw, at) => this.#live(raw, at),
          raw: options.raw,
          onError: (error) => this.#failed(error),
        },
        options.watch,
      ),
    );
    return () => {
      for (const stop of stops) stop();
    };
  }

  #emit(): void {
    this.#onState({ ...this.#state });
  }

  #stored(doc: unknown): void {
    const state = this.#state;
    state.stored = doc === undefined ? null : this.#options.accept(doc);
    // A copy read while a write is in flight is about to be replaced, so
    // only a copy read with no write in flight sets what the next answer
    // is compared with.
    if (this.#writing === 0) {
      this.#written =
        state.stored === null ? null : this.#signature(state.stored);
    }
    this.#emit();
  }

  #live(raw: unknown, at: number): void {
    const state = this.#state;
    const data = this.#options.accept(raw);
    if (data === null) {
      state.error = {
        code: "tool_error",
        message: "unexpected answer from the server",
      };
      this.#emit();
      return;
    }
    state.live = data;
    state.liveAt = at;
    state.error = null;
    this.#emit();
    this.#store(data);
  }

  #store(data: T): void {
    const { path, toStored } = this.#options;
    if (!path) return;
    const sig = this.#signature(data);
    if (sig === this.#written) return;
    this.#written = sig;
    const doc = toStored ? toStored(data, this.#now()) : data;
    this.#writing += 1;
    void this.#write(path, doc, sig);
  }

  async #write(path: string, doc: unknown, sig: string): Promise<void> {
    try {
      await this.#source.write(path, doc);
    } catch (error) {
      console.warn(`runtime: the stored copy ${path} was not written`, error);
      if (this.#written === sig) this.#written = null;
    } finally {
      this.#writing -= 1;
    }
  }

  #failed(error: RuntimeError): void {
    const state = this.#state;
    state.error = error;
    if (ErrorText.unauthorised.has(error.code)) {
      state.live = null;
      state.liveAt = null;
    }
    this.#emit();
  }
}
