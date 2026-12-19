// biome-ignore-all lint/complexity/useOptionalChain: baseline in architecture.json
import { PythonText } from "../../core/python-text";
import type { Clock } from "../../core/types";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import { AnswerWords } from "./answer-words";
import { PermissionScreen } from "./permission-screen";
import { PAUSE, TELL, TEXT_MAX } from "./types";

/** The keys that answer a permission prompt (Python's `herdr_ask.answer_permission`). */
export class PermissionKeys {
  /**
   * @param terminals Herdr's terminals, which hold the `hc` command.
   * @param clock The pause between a key and the next read.
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /**
   * Picks a row of the permission prompt by its label, or gives the prompt
   * your own words on the row that takes them. Returns the label of the row
   * pressed. Nothing is pressed when the row is not there.
   */
  async answer(
    address: string,
    choice: string | null,
    text: string | null,
  ): Promise<string> {
    const hc = this.terminals.hc;
    const prompt = PermissionScreen.read(await hc.text(["read", address], 10));
    if (!prompt || !prompt.rows.length)
      throw new HerdrError(`no permission prompt on the screen of ${address}`);
    const rows = prompt.rows;
    const at = rows.find((row) => row.cursor)?.index ?? 0;
    if (text) {
      const other = prompt.other;
      if (other < 0)
        throw new HerdrError(
          `the permission prompt in ${address} takes no answer in your own words`,
        );
      const amend = TELL.test(rows[other]?.label ?? "") ? [] : ["tab"];
      await hc.text(
        ["keys", address, ...AnswerWords.moves(at, other), ...amend],
        10,
      );
      await this.clock.sleep(PAUSE);
      const again = PermissionScreen.read(await hc.text(["read", address], 10));
      const opened = again?.rows[other];
      if (!opened || !TELL.test(opened.label))
        throw new HerdrError(
          `the permission prompt in ${address} did not open a row for your own words; nothing was sent`,
        );
      await hc.text(
        ["send", "--force", address, PythonText.cut(text, TEXT_MAX)],
        15,
      );
      return opened.label;
    }
    const target = AnswerWords.resolve(rows, choice ?? "");
    await hc.text(
      ["keys", address, ...AnswerWords.moves(at, target), "enter"],
      10,
    );
    return rows[target]?.label ?? "";
  }
}
