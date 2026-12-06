/** What a local slash command in the chat shows. */
export interface CommandChipProps {
  /** The command with its slash, such as "/context". */
  name: string;
  /** What was typed after it; empty for none. */
  args: string;
}

/**
 * A slash command the person ran in the terminal that Claude Code ran
 * itself, such as /context: a small chip in the monospace face on the
 * person's side, as the terminal shows the command where it was typed.
 * It is the person's act, so it sits where their messages sit, but small,
 * because it is no message to the agent.
 */
export function CommandChip({ name, args }: CommandChipProps) {
  return (
    <p className="console-chat-command">
      <span className="console-visually-hidden">Command </span>
      <code className="console-chat-command-name">{name}</code>
      {args ? <code className="console-chat-command-args"> {args}</code> : null}
    </p>
  );
}
