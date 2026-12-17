/** Splits a command from a setting into its arguments, without a shell. */
export class CommandLine {
  /** Splits on spaces; single or double quotes hold an argument together. Nothing is expanded. */
  static split(command: string): string[] {
    const parts: string[] = [];
    for (const match of command.matchAll(/"([^"]*)"|'([^']*)'|(\S+)/g))
      parts.push(match[1] ?? match[2] ?? match[3] ?? "");
    return parts;
  }
}
