import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { HerdrError, HerdrTimeout } from "../errors";
import type { HerdrTerminals } from "../terminals";

/** Seconds `hc send` may wait on a person's draft before Atlas stops it; a plain send takes under one. */
export const HELD_WAIT = 10;

/** Why a send was held, as the console shows it after "Waiting:". */
export const HELD_REASON = "someone is typing in that terminal";

/**
 * `hc send --json` without --force (Python's `herdr.typed`). Herdr answers
 * `started: true` once it has typed the message, for an agent that is idle,
 * done or working alike. While a person has an unfinished draft in the
 * terminal, `hc send` waits until they stop (Herdr's draft_wait, 60 seconds
 * after the last key) and would then paste after their draft. Atlas waits
 * `HELD_WAIT` seconds and then stops it, which types nothing, as tried
 * against a terminal with a draft. Herdr may still have typed it just
 * before the stop, so the answer is `held` only while the input box still
 * holds text; otherwise it is unsure. A held answer keeps the message in the
 * console with Retry, and nothing goes out later on its own. An answer
 * without `started: true` is unsure too.
 */
export class TypedSend {
  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The time each result carries.
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /** Types the message, and says whether Herdr typed it, held it, or did not say. */
  async send(address: string, text: string): Promise<Record<string, unknown>> {
    const at = () => Times.iso(this.clock.now());
    let out: string;
    try {
      out = await this.terminals.hc.text(
        ["send", address, text, "--json"],
        HELD_WAIT,
      );
    } catch (error) {
      if (!(error instanceof HerdrTimeout)) throw error;
      if (await this.drafted(address))
        return {
          address,
          sent: false,
          held: true,
          reason: HELD_REASON,
          at: at(),
        };
      return {
        address,
        sent: null,
        unsure: true,
        reason: error.message,
        at: at(),
      };
    }
    if (TypedSend.started(out)) return { address, sent: true, at: at() };
    return {
      address,
      sent: null,
      unsure: true,
      at: at(),
      reason:
        "Herdr took the message but did not say it typed it; it may still arrive",
    };
  }

  /**
   * Whether Claude Code's input box still holds text. Herdr pastes after a
   * draft and presses Enter, which empties the box, so text there means
   * Herdr has not typed the message. A screen that cannot be read counts as
   * no draft, so the send stays unsure.
   */
  private async drafted(address: string): Promise<boolean> {
    try {
      return TypedSend.boxHolds(
        await this.terminals.hc.text(["read", address], 10),
      );
    } catch (error) {
      if (error instanceof HerdrError) return false;
      throw error;
    }
  }

  /** Whether the last screen line that starts with ❯, Claude Code's input box, holds text. */
  static boxHolds(screen: string): boolean {
    const boxes = screen
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("❯"));
    return (boxes.at(-1)?.slice(1).trim() ?? "") !== "";
  }

  /**
   * Whether `hc send --json` answered that it typed the message. Read as
   * text, so an answer that is not JSON is simply not `started: true`.
   */
  static started(out: string): boolean {
    return /"started"\s*:\s*true\b/.test(out);
  }
}
