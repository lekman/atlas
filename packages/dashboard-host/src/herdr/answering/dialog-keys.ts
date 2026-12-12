import type { Clock } from "../../core/types";
import type { HerdrTerminals } from "../terminals";
import type { Dialog } from "./dialog";
import { DialogScreen } from "./dialog-screen";
import { PAUSE } from "./types";

/**
 * The keys one answer presses in one terminal, and the screen read between
 * them: `hc read`, `hc keys` and `hc send --force`, with the pause the
 * terminal needs to draw what a key changed.
 */
export class DialogKeys {
  /** Each answer as the review must list it, in the order answered. */
  protected readonly expected: string[] = [];

  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The pause between a key and the next read.
   * @param address The terminal that shows the dialog.
   */
  constructor(
    protected readonly terminals: HerdrTerminals,
    protected readonly clock: Clock,
    readonly address: string,
  ) {}

  /** The dialog on the screen now, after the pause unless `wait` is false. */
  async read(wait = true): Promise<Dialog> {
    if (wait) await this.clock.sleep(PAUSE);
    const screen = await this.terminals.hc.text(["read", this.address], 10);
    return DialogScreen.read(screen);
  }

  /** Presses the keys, when there are any. */
  async keys(...keys: string[]): Promise<void> {
    if (keys.length)
      await this.terminals.hc.text(["keys", this.address, ...keys], 10);
  }

  /** Types words into the Other row; `hc send` presses Enter after them. */
  async typeOther(text: string): Promise<void> {
    await this.terminals.hc.text(["send", "--force", this.address, text], 15);
  }

  /**
   * The tab one Left or Right away. These keys move the caret on the Other
   * row, so the cursor leaves that row first.
   */
  async turn(dialog: Dialog, key: string): Promise<Dialog> {
    const onOther =
      dialog.kind === "question" &&
      dialog.rows.length > 0 &&
      dialog.cursor === dialog.rows.length - 1;
    if (onOther) await this.keys("up");
    await this.keys(key);
    return this.read();
  }

  /** The first question's tab, one Left at a time. */
  async firstTab(dialog: Dialog, count: number): Promise<Dialog> {
    let shown = dialog;
    for (let i = 0; i < count + 1; i++) shown = await this.turn(shown, "left");
    return shown;
  }
}
