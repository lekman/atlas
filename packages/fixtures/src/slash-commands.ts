/** One slash command, as the dashboard host's `herdr_commands` lists it. */
export interface SampleSlashCommand {
  name: string;
  description: string;
  source: "built-in" | "user" | "project" | "plugin";
}

const command = (
  name: string,
  description: string,
  source: SampleSlashCommand["source"] = "plugin",
): SampleSlashCommand => ({ name, description, source });

/**
 * The slash commands of the sample terminal's Claude Code session: a few
 * of Claude Code's own, a project command of the invented depot, and the
 * public ai-toolkit skills the Shortcuts panel names, all but
 * `/commander:restart`, so a story shows a shortcut its terminal lacks.
 */
export const sampleSlashCommands: SampleSlashCommand[] = [
  command("/clear", "Clear the conversation and start again", "built-in"),
  command("/compact", "Summarise the conversation to free context", "built-in"),
  command("/cost", "Show the session's cost and duration", "built-in"),
  command("/depot-check", "Check the depot's alert routes", "project"),
  command("/git:commit", "Analyse changes and make grouped commits"),
  command("/help", "List the commands", "built-in"),
  command("/model", "Choose the model", "built-in"),
  command("/planner:next", "Pick the next task and start it"),
  command("/planner:today", "Show the day's plan"),
  command("/share:page", "Share a Markdown document as a page"),
  command("/tone:write", "Apply the house tone to a document"),
  command("/wrap:handover", "Write a handover note for another agent"),
  command("/wrap:session", "End a long session with a handover"),
];
