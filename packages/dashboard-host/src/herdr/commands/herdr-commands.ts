import { PythonText } from "../../core/python-text";
import { Times } from "../../core/times";
import type { Clock } from "../../core/types";
import { Address } from "../address";
import { HerdrError } from "../errors";
import type { HerdrTerminals } from "../terminals";
import { COMMANDS_SCRIPT } from "./commands-script";
import { SlashCommands } from "./slash-commands";
import type { CommandsAnswer } from "./types";

/**
 * The slash commands a Claude Code session in a Herdr terminal can run, for
 * the console's slash menu (Python's `herdr_commands`). Claude Code's own
 * are a fixed list; the rest are read on the terminal's own machine through
 * `hc exec`, and only each one's name and one-line description leave it.
 */
export class HerdrCommands {
  /**
   * @param terminals Herdr's terminals, holding the `hc` command
   * @param clock the time each answer is stamped with
   */
  constructor(
    private readonly terminals: HerdrTerminals,
    private readonly clock: Clock,
  ) {}

  /** The slash commands the session in one terminal can run. Changes nothing. */
  async list(args: Record<string, unknown>): Promise<CommandsAnswer> {
    let address = PythonText.strip(PythonText.of(args.address));
    if (!Address.valid(address))
      throw new HerdrError(
        "address must be a Herdr terminal address, such as t3 or server/t8",
      );
    const local = await this.terminals.localMachine();
    address = Address.forHc(address, local);
    const [machine] = Address.split(address, local);
    const pid = await this.terminals.claudePid(address);
    const on = address.includes("/") ? ["--on", machine] : [];
    const out = await this.terminals.hc.bytes(
      [
        "exec",
        ...on,
        "--timeout",
        "20",
        "/bin/sh",
        "-c",
        COMMANDS_SCRIPT,
        "sh",
        String(pid),
      ],
      30,
    );
    return {
      address: Address.full(address, local),
      commands: SlashCommands.parse(
        new TextDecoder("utf-8", { ignoreBOM: true }).decode(out),
      ),
      fetchedAt: Times.iso(this.clock.now()),
    };
  }
}
