/** Splits a command from a setting into its arguments, without a shell. */
export class CommandLine {
  /** Splits on spaces. Quotes hold spaces together, also inside an argument. Nothing is expanded. */
  static split(command: string): string[] {
    const argument = /(?:"[^"]*"|'[^']*'|[^\s"']|["'])+/g;
    return Array.from(command.matchAll(argument), ([text]) =>
      text.replace(/"([^"]*)"|'([^']*)'/g, "$1$2"),
    );
  }
}
