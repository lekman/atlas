/** One slash command a terminal's Claude Code session can run, as `herdr_commands` lists it. */
export interface SlashCommand {
  /** The command with its slash, such as "/git:commit". */
  name: string;
  /** What it does, in one line, from its front matter; may be empty. */
  description: string;
  /** Where it comes from: built-in, user, project or plugin. */
  source: string;
}

const isCommand = (c: unknown): c is SlashCommand =>
  typeof c === "object" &&
  c !== null &&
  typeof (c as SlashCommand).name === "string" &&
  (c as SlashCommand).name.startsWith("/") &&
  typeof (c as SlashCommand).description === "string";

/** A command typed at the start of the box, with what follows it. */
const LEADING = /^\/[^\s]*\s?/;

/**
 * The slash menu's rules: reading the host's list, narrowing it as the
 * reader types, and putting a picked command into the box.
 */
export class SlashCommands {
  /** The host's list, or null when the answer isn't one. */
  static read(value: unknown): SlashCommand[] | null {
    const doc = value as { commands?: unknown } | null;
    if (!doc || !Array.isArray(doc.commands)) return null;
    return doc.commands.filter(isCommand).map((c) => ({
      name: c.name,
      description: c.description,
      source: typeof c.source === "string" ? c.source : "",
    }));
  }

  /**
   * The commands that match what was typed, with or without its slash:
   * those whose name starts with it first, then those whose name or
   * description holds it, each in the list's order.
   */
  static filter(
    commands: readonly SlashCommand[],
    typed: string,
  ): SlashCommand[] {
    const q = typed.trim().replace(/^\//, "").toLowerCase();
    if (!q) return [...commands];
    const name = (c: SlashCommand) => c.name.slice(1).toLowerCase();
    const starts = commands.filter((c) => name(c).startsWith(q));
    const holds = commands.filter(
      (c) =>
        !name(c).startsWith(q) &&
        (name(c).includes(q) || c.description.toLowerCase().includes(q)),
    );
    return [...starts, ...holds];
  }

  /** The box's text with the command at its start, in place of one already there, and a space after it. */
  static insert(text: string, command: string): string {
    const rest = text.replace(LEADING, "");
    return `${command} ${rest}`;
  }

  /** Whether a command, such as "/git:commit" with or without arguments, is in the list. */
  static has(commands: readonly SlashCommand[], command: string): boolean {
    const name = command.trim().split(/\s+/)[0] ?? "";
    return commands.some((c) => c.name === name);
  }
}
