/** One entry of the console's slash menu. */
export interface SlashCommand {
  /** The command as typed, with its slash: `/clear`, `/git:commit`. */
  name: string;
  /** What it does, in one line of at most 200 characters. */
  description: string;
  /** Where it comes from: user, project, plugin or built-in. */
  source: string;
}

/** What `herdr_commands` answers. */
export interface CommandsAnswer {
  /** The terminal's full address, with its machine. */
  address: string;
  /** The slash commands, sorted by name. */
  commands: SlashCommand[];
  /** When the list was read, in ISO time. */
  fetchedAt: string;
}
