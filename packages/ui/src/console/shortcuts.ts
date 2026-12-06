import { type SlashCommand, SlashCommands } from "./slash-commands";

/** One button in the Shortcuts panel: a plain label and the command it puts in the send box. */
export interface Shortcut {
  /** What the button says, in plain words. */
  label: string;
  /** The command it puts in the box, such as "/git:commit". */
  command: string;
}

/** A shortcut as the panel draws it: whether its terminal has its command, and if not, why. */
export interface ShortcutState extends Shortcut {
  /** Why it cannot be used here, in words, or null when it can. */
  unavailable: string | null;
}

/**
 * The Shortcuts panel's rules. The list comes from the sidebar
 * configuration's `shortcuts`; with none there, `DEFAULT` applies: the
 * public ai-toolkit skills the owner uses most.
 */
export class Shortcuts {
  /** The shortcuts when the configuration names none. */
  static readonly DEFAULT: readonly Shortcut[] = [
    { label: "Commit", command: "/git:commit" },
    { label: "Next task", command: "/planner:next" },
    { label: "Today", command: "/planner:today" },
    { label: "Share page", command: "/share:page" },
    { label: "Tone check", command: "/tone:write" },
    { label: "Wrap session", command: "/wrap:session" },
    { label: "Handover", command: "/wrap:handover" },
    { label: "Restart sessions", command: "/commander:restart" },
  ];

  /**
   * Each shortcut with whether its terminal can run it. Only a list the
   * host gave marks one unavailable; before the list comes, or when it
   * could not be read, every shortcut stays usable.
   */
  static states(
    shortcuts: readonly Shortcut[],
    commands: readonly SlashCommand[] | null,
  ): ShortcutState[] {
    return shortcuts.map((s) => ({
      ...s,
      unavailable:
        commands && !SlashCommands.has(commands, s.command)
          ? `${s.command.split(/\s+/)[0]} isn't installed for this agent.`
          : null,
    }));
  }

  /** The text a shortcut puts in the box: its command and a space, ready for what follows. */
  static draft(shortcut: Shortcut): string {
    return `${shortcut.command.trimEnd()} `;
  }
}
