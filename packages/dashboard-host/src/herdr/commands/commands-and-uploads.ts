import { ToolAnswers } from "../../core/tool-answers";
import type { Clock, Log, ToolHandler } from "../../core/types";
import type { HerdrTerminals } from "../terminals";
import { HerdrUpload } from "../upload/herdr-upload";
import { HerdrCommands } from "./herdr-commands";

/**
 * The tools `herdr_commands` (an agent's slash commands) and `herdr_upload`
 * (files sent with a message), answered as the Python host's
 * `dashboard_mcp.handle` answered them: the result as JSON text and as
 * structured content, or "<name> failed: <message>" in the log and the first
 * 300 characters of the message as an error.
 */
export class HerdrCommandsAndUploads {
  private readonly commands: HerdrCommands;
  private readonly upload: HerdrUpload;

  /**
   * @param terminals Herdr's terminals, holding the `hc` command
   * @param clock the time each answer is stamped with
   * @param log where a failed call is logged
   */
  constructor(
    terminals: HerdrTerminals,
    clock: Clock,
    private readonly log: Log,
  ) {
    this.commands = new HerdrCommands(terminals, clock);
    this.upload = new HerdrUpload(terminals, clock);
  }

  /** Each tool's code, by the tool's name. */
  handlers(): Record<string, ToolHandler> {
    return {
      herdr_commands: (args) =>
        ToolAnswers.run("herdr_commands", this.log, () =>
          this.commands.list(args ?? {}),
        ),
      herdr_upload: (args) =>
        ToolAnswers.run("herdr_upload", this.log, () =>
          this.upload.send(args ?? {}),
        ),
    };
  }
}
