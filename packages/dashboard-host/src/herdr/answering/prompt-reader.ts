// biome-ignore-all lint/complexity/useOptionalChain: baseline in architecture.json
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import type { PermissionDetail, PromptReader, WaitingQuestion } from "../types";
import { PermissionScreen } from "./permission-screen";
import { WaitingQuestions } from "./waiting-questions";

/**
 * Reads the dialogs a terminal shows for Herdr's reading tools (Python's
 * `herdr.permission_detail`, `herdr.screen_question` and
 * `herdr_ask.waiting_questions`). A screen that cannot be read gives nothing.
 */
export class HerdrPromptReader implements PromptReader {
  /** @param terminals Herdr's terminals, which hold the `hc` command. */
  constructor(private readonly terminals: HerdrTerminals) {}

  /** A permission prompt's rows as the screen shows them, and the one that takes your own words; {} when there is none. */
  async permissionDetail(address: string): Promise<PermissionDetail> {
    const screen = await this.screen(address);
    const prompt = screen === null ? null : PermissionScreen.read(screen);
    if (!prompt || !prompt.rows.length) return {};
    return {
      options: prompt.rows.map((row) => row.label),
      otherOption:
        prompt.other >= 0 ? "No, and tell Claude what to do differently" : null,
    };
  }

  /** The question a terminal's screen shows, for a call its transcript does not hold yet. */
  async screenQuestion(address: string): Promise<WaitingQuestion | null> {
    const screen = await this.screen(address);
    return screen === null ? null : WaitingQuestions.onScreen(screen);
  }

  /** The questions of the AskUserQuestion call that has no result yet, or null. */
  waitingQuestions(
    entries: readonly Record<string, unknown>[],
  ): WaitingQuestion[] | null {
    return WaitingQuestions.of(entries);
  }

  /** `hc read` of the terminal, or null when Herdr cannot read it. */
  private async screen(address: string): Promise<string | null> {
    let screen: string | null = null;
    try {
      screen = await this.terminals.hc.text(["read", address], 10);
    } catch (error) {
      // Python caught HerdrError here: an unreadable screen shows no prompt.
      if (!(error instanceof HerdrError)) throw error;
    }
    return screen;
  }
}
