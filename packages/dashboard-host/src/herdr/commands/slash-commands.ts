import { PythonText } from "../../core/python-text";
import { ShortText } from "../short-text";
import type { SlashCommand } from "./types";

/**
 * Claude Code's own commands, with what each does in a few words. A fixed
 * list: Claude Code has no command that prints them.
 */
export const BUILT_IN_COMMANDS: readonly (readonly [string, string])[] = [
  ["/add-dir", "Add a working folder"],
  ["/agents", "Manage subagents"],
  ["/clear", "Clear the conversation and start again"],
  ["/compact", "Summarise the conversation to free context"],
  ["/config", "Open the settings"],
  ["/context", "Show what fills the context window"],
  ["/cost", "Show the session's cost and duration"],
  ["/doctor", "Check the installation"],
  ["/export", "Export the conversation"],
  ["/help", "List the commands"],
  ["/hooks", "Manage hooks"],
  ["/init", "Write a CLAUDE.md for this project"],
  ["/mcp", "Manage MCP servers"],
  ["/memory", "Edit the memory files"],
  ["/model", "Choose the model"],
  ["/permissions", "Manage what tools may do"],
  ["/plugin", "Manage plugins"],
  ["/resume", "Resume an earlier conversation"],
  ["/review", "Review a pull request"],
  ["/rewind", "Go back to an earlier point"],
  ["/status", "Show the version, model and account"],
  ["/usage", "Show the plan's usage limits"],
];

/** A command's name as the slash menu takes it (Python's `NAME.fullmatch`). */
const NAME = /^[A-Za-z0-9][A-Za-z0-9:._-]{0,79}$/;

/** The kinds of line the commands script prints. */
const KINDS = new Set(["user", "project", "plugin"]);

/** The slash menu's list, from what the commands script printed. */
export class SlashCommands {
  /** One line of plain text: quotes around it removed, spaces collapsed, at most 200 characters. */
  static cleanDescription(text: string): string {
    let clean = PythonText.squash(text);
    const first = clean[0];
    if (
      PythonText.length(clean) >= 2 &&
      (first === '"' || first === "'") &&
      clean.at(-1) === first
    )
      clean = clean.slice(1, -1);
    return ShortText.short(clean, 200);
  }

  /** The commands the script printed, each once (the first wins), with Claude Code's own; sorted by name. */
  static parse(out: string): SlashCommand[] {
    const found = new Map<string, SlashCommand>();
    for (const line of PythonText.splitLines(out)) {
      const parts = line.split("\t");
      const kind = parts[0] ?? "";
      if (parts.length < 3 || !KINDS.has(kind)) continue;
      let name = parts[1] ?? "";
      const named = PythonText.strip(parts[2] ?? "");
      const description = parts.length > 3 ? (parts[3] ?? "") : "";
      if (named && kind === "plugin" && name.includes(":"))
        name = `${name.slice(0, name.indexOf(":"))}:${named}`;
      else if (named && kind !== "plugin") name = named;
      if (!NAME.test(name)) continue;
      const key = `/${name}`;
      if (!found.has(key))
        found.set(key, {
          name: key,
          description: SlashCommands.cleanDescription(description),
          source: kind,
        });
    }
    for (const [name, description] of BUILT_IN_COMMANDS)
      if (!found.has(name))
        found.set(name, { name, description, source: "built-in" });
    return [...found.values()].sort((a, b) =>
      a.name < b.name ? -1 : a.name > b.name ? 1 : 0,
    );
  }
}
