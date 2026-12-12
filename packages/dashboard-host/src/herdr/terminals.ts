import { PythonText } from "../core/python-text";
import type { Hc } from "../core/types";
import { HerdrError } from "./errors";
import { HerdrOutput } from "./output";

/** A JSON object, or an empty one for anything else (Python's `x if isinstance(x, dict) else {}`). */
const objectOf = (value: unknown): Record<string, unknown> =>
  value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};

/**
 * The facts about terminals every Herdr tool needs: `hc ... --json`, this
 * computer's own name in Herdr, and the Claude Code process in a terminal.
 * Holds this computer's name once it is known, for the life of the host.
 */
export class HerdrTerminals {
  private localName: { value: string | null } | null = null;

  /** @param hc herdr-core's `hc` command. */
  constructor(readonly hc: Hc) {}

  /** `hc <args> --json`, parsed (Python's `hc_json`). */
  async json(args: readonly string[], timeoutSeconds = 20): Promise<unknown> {
    const out = await this.hc.text([...args, "--json"], timeoutSeconds);
    return HerdrOutput.json(out, args[0] ?? "");
  }

  /**
   * This computer's name in Herdr (`macbook`, `server`), which `hc ls`
   * leaves off its own addresses; "" when Herdr cannot say, which is not
   * kept, so the next call asks again.
   */
  async localMachine(): Promise<string> {
    if (this.localName === null) {
      let status: unknown;
      try {
        status = await this.json(["server", "status"], 10);
      } catch (error) {
        if (error instanceof HerdrError) return "";
        throw error;
      }
      const name = objectOf(objectOf(status).core).name;
      const text = PythonText.of(name);
      this.localName = { value: text || null };
    }
    return this.localName.value ?? "";
  }

  /** Sets or forgets this computer's name, as the Python tests set `_local_name`. */
  rememberLocal(name: string | null | undefined): void {
    this.localName = name === undefined ? null : { value: name || null };
  }

  /** The process id of the Claude Code session in a terminal, from `hc get`; an error when there is none. */
  async claudePid(address: string): Promise<number> {
    const got = objectOf(await this.json(["get", address], 10));
    const foreground = objectOf(got.foreground);
    const pid = foreground.pid;
    if (typeof pid !== "number" || !Number.isInteger(pid))
      throw new HerdrError(`${address} has no running program`);
    const argv = Array.isArray(foreground.argv) ? foreground.argv : [];
    if (
      !argv.some((a) => (String(a).split("/").pop() ?? "").includes("claude"))
    )
      throw new HerdrError(`${address} isn't running Claude Code`);
    return pid;
  }
}
