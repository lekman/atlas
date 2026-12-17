import type { CommandOptions, Commands } from "./types";

/** How long one command may take: ten minutes. */
const TIMEOUT_MILLISECONDS = 600_000;

/** A command that failed. The message names the program and never its arguments or output. */
export class CommandFailed extends Error {
  constructor(program: string, exitCode: number | null) {
    super(`${program.split("/").at(-1)} exited with ${exitCode}`);
    this.name = "CommandFailed";
  }
}

/** Commands run as processes on this machine, without a shell. */
export class ProcessCommands implements Commands {
  async run(command: string[], options: CommandOptions = {}): Promise<string> {
    const child = Bun.spawn(command, {
      stdin: ProcessCommands.#input(options),
      stdout: options.outputFile ? Bun.file(options.outputFile) : "pipe",
      stderr: "ignore",
      timeout: TIMEOUT_MILLISECONDS,
    });
    const output =
      child.stdout instanceof ReadableStream
        ? await new Response(child.stdout).text()
        : "";
    const exitCode = await child.exited;
    if (exitCode !== 0) throw new CommandFailed(command[0] ?? "", exitCode);
    return output;
  }

  static #input({ input }: CommandOptions) {
    if (!input) return "ignore" as const;
    return "file" in input
      ? Bun.file(input.file)
      : new TextEncoder().encode(input.text);
  }
}
