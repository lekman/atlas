import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import { type JsonObject, PythonValue } from "./python-value";
import { SCREEN_LINES_MAX, SCREEN_TEXT_MAX } from "./types";

/** The text on one terminal's screen (`herdr_screen`). */
export class HerdrScreen {
  /**
   * @param terminals `hc`, and this computer's name in Herdr
   * @param clock the time each read is stamped with
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /**
   * The text on a terminal's screen, as `hc read --json` gives it: plain
   * text, no colour. `lines` adds that many lines of history above the
   * screen. Changes nothing.
   */
  async read(args: Record<string, unknown>): Promise<JsonObject> {
    let address = PythonText.strip(PythonValue.text(args.address));
    if (!Address.valid(address))
      throw new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      );
    const asked = args.lines;
    const lines = PythonValue.isWholeNumber(asked)
      ? Math.max(0, Math.min(asked, SCREEN_LINES_MAX))
      : 0;
    const local = await this.terminals.localMachine();
    address = Address.forHc(address, local);
    const [machine, terminal] = Address.split(address, local);
    const more = lines ? ["--lines", String(lines)] : [];
    const got = await this.terminals.json(["read", address, ...more], 10);
    if (!PythonValue.isDict(got) || typeof got.text !== "string")
      throw new HerdrError(`hc read gave no screen for ${address}`);
    return {
      address: Address.full(address, local),
      machine,
      terminal,
      text: PythonText.slice(got.text, -SCREEN_TEXT_MAX),
      complete: got.complete !== false,
      how: PythonValue.truthy(got.how) ? PythonValue.str(got.how) : "screen",
      lines,
      fetchedAt: Times.iso(this.clock.now()),
    };
  }
}
