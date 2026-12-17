import { cp } from "node:fs/promises";

import type { CommandOptions, Commands } from "../types";

/** Stands in for Docker and age in the specs. It records each command, and "encrypts" by copying the file. */
export class FakeCommands implements Commands {
  readonly calls: string[][] = [];
  readonly inputs: CommandOptions["input"][] = [];
  /** What the row count prints. */
  rows = "public.client 5\npublic.dashboard_item 1200\n";
  /** What a restored container's row count prints, when it differs. */
  restoredRows?: string;
  /** What iCloud says about each file of a day. */
  uploads = "uploaded\nuploaded\nuploaded\n";
  /** A word that makes a command fail when it is one of its arguments. */
  failOn?: string;

  async run(command: string[], options: CommandOptions = {}): Promise<string> {
    this.calls.push(command);
    this.inputs.push(options.input);
    if (this.failOn && command.includes(this.failOn))
      throw new Error(`${this.failOn} exited with 1`);
    if (options.outputFile) await Bun.write(options.outputFile, "dump");
    const output = command.indexOf("--output");
    if (output > 0) await cp(command.at(-1) ?? "", command[output + 1] ?? "");
    if (command.includes("JavaScript")) return this.uploads;
    if (command.includes("inspect")) return "postgres:17.6-alpine\n";
    if (command.includes("print-identity")) return "the private key\n";
    if (!command.includes("psql")) return "";
    const restored = command.some((part) => part.startsWith("atlas-restore-"));
    return restored ? (this.restoredRows ?? this.rows) : this.rows;
  }

  /** How many commands held this word. */
  count(word: string): number {
    return this.calls.filter((call) => call.includes(word)).length;
  }
}
