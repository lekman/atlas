import { describeError, type RuntimeError } from "@atlas/runtime";
import { ScreenText, type SessionScreen } from "@atlas/ui/console";

/** How one read of the screen went. */
export type ScreenResult =
  { ok: true; value: unknown } | { ok: false; error: RuntimeError };

/** How the poller waits between reads: a timer it can set and clear, `setTimeout` in the page. */
export interface PollTimers {
  set(run: () => void, ms: number): unknown;
  clear(handle: unknown): void;
}

/**
 * How often the Terminal view reads an agent's terminal, and what each
 * read means for what it shows. A read every 1.5 seconds while the screen
 * answers; after a failure the wait doubles, up to 30 seconds, and the
 * first good read brings it back to 1.5.
 */
export class ScreenPoll {
  /** The wait between reads while the screen answers, in milliseconds. */
  static readonly EVERY = 1500;
  /** The longest wait after failures, in milliseconds. */
  static readonly LONGEST = 30000;
  /** Lines of history read above the screen, so the reader can scroll back. */
  static readonly HISTORY = 200;

  /** The wait before the next read, after this many failures in a row. */
  static delay(failures: number): number {
    return Math.min(ScreenPoll.LONGEST, ScreenPoll.EVERY * 2 ** failures);
  }

  /** Why the screen could not be read, in words: the host's own message when it gave one. */
  static reason(error: RuntimeError): string {
    return (error.code === "tool_error" || error.code === "upstream_error") &&
      error.message
      ? `${error.message.replace(/[.\s]+$/, "")}.`
      : describeError(error, "The dashboard host");
  }

  /** What the view shows after a read: the new screen, or the last one marked not reachable. */
  static next(before: SessionScreen, result: ScreenResult): SessionScreen {
    if (!result.ok)
      return {
        text: before.text,
        state: "unreachable",
        reason: ScreenPoll.reason(result.error),
      };
    const doc = ScreenText.read(result.value);
    return doc
      ? { text: doc.text, state: "live" }
      : {
          text: before.text,
          state: "unreachable",
          reason: "The dashboard host answered without a screen.",
        };
  }
}

/**
 * Reads a terminal's screen again and again: at once on start, then after
 * each answer by `ScreenPoll.delay`. One read is out at a time; `now`
 * reads again as soon as the current read is back. `stop` aborts the
 * signal each read was given, so a read still waiting its turn never
 * starts, and a read still out reports nothing.
 */
export class ScreenPoller {
  #failures = 0;
  #timer: unknown = null;
  #running = false;
  #reading = false;
  #again = false;
  #stopped: AbortController | null = null;
  readonly #read: (signal: AbortSignal) => Promise<unknown>;
  readonly #report: (result: ScreenResult) => void;
  readonly #timers: PollTimers;

  /**
   * `read` reads the screen once, and starts no read once its signal is
   * aborted; `report` hears how each read went.
   */
  constructor(
    read: (signal: AbortSignal) => Promise<unknown>,
    report: (result: ScreenResult) => void,
    timers: PollTimers,
  ) {
    this.#read = read;
    this.#report = report;
    this.#timers = timers;
  }

  /** Starts reading, with a read at once. */
  start(): void {
    if (this.#running) return;
    this.#running = true;
    this.#stopped = new AbortController();
    this.#tick();
  }

  /** Stops reading: no read starts after this, and nothing more is reported. */
  stop(): void {
    this.#stopped?.abort();
    this.#stopped = null;
    this.#running = false;
    this.#reading = false;
    this.#again = false;
    if (this.#timer !== null) this.#timers.clear(this.#timer);
    this.#timer = null;
  }

  /** Reads at once, as after a line was sent, or once the current read is back. */
  now(): void {
    if (!this.#running) return;
    if (this.#reading) {
      this.#again = true;
      return;
    }
    if (this.#timer !== null) this.#timers.clear(this.#timer);
    this.#timer = null;
    this.#tick();
  }

  #tick(): void {
    const signal = this.#stopped?.signal ?? AbortSignal.abort();
    this.#reading = true;
    this.#read(signal).then(
      (value) => this.#done(signal, { ok: true, value }),
      (error: RuntimeError) => this.#done(signal, { ok: false, error }),
    );
  }

  /** A read whose signal was aborted is from a stopped run, and reports nothing. */
  #done(signal: AbortSignal, result: ScreenResult): void {
    if (signal.aborted) return;
    this.#reading = false;
    // An answer with no screen counts as a failure, so it backs off too.
    const good = result.ok && ScreenText.read(result.value) !== null;
    this.#failures = good ? 0 : this.#failures + 1;
    this.#report(result);
    const wait = this.#again ? 0 : ScreenPoll.delay(this.#failures);
    this.#again = false;
    this.#timer = this.#timers.set(() => {
      this.#timer = null;
      this.#tick();
    }, wait);
  }
}
