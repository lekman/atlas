// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json

import { describe, expect, it } from "bun:test";
import { sampleCommandError, sampleLocalCommand } from "@atlas/fixtures";

import { LocalCommands } from "./local-commands";

describe("LocalCommands.of", () => {
  it("reads the command with its slash and its arguments", () => {
    expect(LocalCommands.of(sampleCommandError[0]!.text)).toEqual([
      { kind: "command", name: "/model", args: "depot-fast" },
    ]);
    expect(LocalCommands.of(sampleLocalCommand[1]!.text)).toEqual([
      { kind: "command", name: "/context", args: "" },
    ]);
  });

  it("reads Markdown output as Markdown, with its tables and headings", () => {
    const [output] = LocalCommands.of(sampleLocalCommand[2]!.text)!;
    expect(output).toMatchObject({
      kind: "output",
      stream: "stdout",
      markdown: true,
    });
    expect(output?.kind === "output" && output.text).toStartWith(
      "## Context usage",
    );
  });

  it("reads an error from stderr, as plain text", () => {
    expect(LocalCommands.of(sampleCommandError[1]!.text)).toEqual([
      {
        kind: "output",
        stream: "stderr",
        markdown: false,
        text: "Model 'depot-fast' not found. Run /model to see the models you can use.",
      },
    ]);
  });

  it("hides the caveat Claude Code writes for the model", () => {
    expect(LocalCommands.of(sampleLocalCommand[0]!.text)).toEqual([]);
  });

  it("reads a command and its output written in one step, and an older command with only its message", () => {
    expect(
      LocalCommands.of(
        "<command-message>cost</command-message>\n<command-args></command-args>\n<local-command-stdout>Total: 3 hours</local-command-stdout>",
      ),
    ).toEqual([
      { kind: "command", name: "/cost", args: "" },
      {
        kind: "output",
        stream: "stdout",
        markdown: false,
        text: "Total: 3 hours",
      },
    ]);
  });

  it("takes out terminal colour codes, and keeps text that looks like a tag", () => {
    const esc = String.fromCharCode(27);
    const [output] = LocalCommands.of(
      `<local-command-stdout>${esc}[1mSet${esc}[22m the model to <default></local-command-stdout>`,
    )!;
    expect(output).toMatchObject({ text: "Set the model to <default>" });
  });

  it("reads long runs of spaces and blank lines in time with their length", () => {
    const started = performance.now();
    LocalCommands.of(
      `<local-command-stdout>${"\n".repeat(50000)}${" ".repeat(50000)}x</local-command-stdout>`,
    );
    expect(performance.now() - started).toBeLessThan(200);
  });

  it("keeps what is left of an output the host cut before its closing tag", () => {
    expect(
      LocalCommands.of("<local-command-stdout>## Context usage\n| a |…"),
    ).toEqual([
      {
        kind: "output",
        stream: "stdout",
        markdown: true,
        text: "## Context usage\n| a |…",
      },
    ]);
  });

  it("reads a step with the person's words outside the tags as no command, so the words stay", () => {
    expect(
      LocalCommands.of(
        "<command-name>/context</command-name> and then tidy the queues",
      ),
    ).toBeNull();
    expect(
      LocalCommands.of(
        "<command-name>/context</command-name>\n<command-args></command-args>\n",
      ),
    ).toEqual([{ kind: "command", name: "/context", args: "" }]);
  });

  it("leaves an empty output out", () => {
    expect(
      LocalCommands.of("<local-command-stdout></local-command-stdout>"),
    ).toEqual([]);
  });

  it("reads nothing from what the person wrote, or from another tag", () => {
    expect(LocalCommands.of("Run /context for me")).toBeNull();
    expect(
      LocalCommands.of("<task-notification>done</task-notification>"),
    ).toBeNull();
  });
});
