// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { describe, expect, mock, test } from "bun:test";
import { sampleDataset } from "@atlas/fixtures";

import { ShellActions } from "./shell-actions";

/** A handler with every target recorded. */
function targets() {
  return {
    dataset: sampleDataset,
    fire: mock(),
    deselect: mock(),
    openDetails: mock(),
    toast: mock(),
    onAction: mock(),
  };
}

describe("ShellActions", () => {
  test("Details opens the details pane and goes no further", () => {
    const shell = targets();
    ShellActions.handler(shell)("details", "send-invoices");
    expect(shell.openDetails).toHaveBeenCalled();
    expect(shell.toast).not.toHaveBeenCalled();
    expect(shell.onAction).not.toHaveBeenCalled();
  });

  test("Answer records a decision, clears the selection and tells the app", () => {
    const shell = targets();
    const question = sampleDataset.questions[0]!;
    ShellActions.handler(shell)("answer", question.id);
    expect(shell.fire.mock.calls[0]?.[0]).toMatchObject({
      type: "question-answered",
      questionId: question.id,
    });
    expect(shell.deselect).toHaveBeenCalled();
    expect(shell.toast).toHaveBeenCalledWith("Answer recorded as a decision");
    expect(shell.onAction).toHaveBeenCalledWith("answer", question.id);
  });

  test("Answer on a record that is not a question fires nothing", () => {
    const shell = targets();
    ShellActions.handler(shell)("answer", "send-invoices");
    expect(shell.fire).not.toHaveBeenCalled();
    expect(shell.deselect).not.toHaveBeenCalled();
  });

  test("any other action shows its toast and goes to the app", () => {
    const shell = targets();
    ShellActions.handler(shell)("pause", "invoices");
    expect(shell.toast).toHaveBeenCalledWith("Paused");
    expect(shell.onAction).toHaveBeenCalledWith("pause", "invoices");
  });
});
