import { describe, expect, it } from "bun:test";

import { parseMarkdown } from "@atlas/core/markdown";

import type { PullRequest } from "../../sidebar/details/pulls";
import type { WorkItem } from "../../sidebar/worklist/model";
import { TaskDetailRules } from "./task-detail";

const task = (over: Partial<WorkItem>): WorkItem =>
  ({ ref: "db:1", title: "A task", customer: "halcyon", ...over }) as WorkItem;

describe("TaskDetailRules.databaseStateOf", () => {
  it("takes the database state when the task has one", () => {
    expect(TaskDetailRules.databaseStateOf(task({ state: "review" }))).toBe(
      "review",
    );
  });

  it("reads older worklists from the done mark and the flags", () => {
    expect(TaskDetailRules.databaseStateOf(task({ done: true }))).toBe("done");
    expect(TaskDetailRules.databaseStateOf(task({ flags: ["merged"] }))).toBe(
      "merged",
    );
    expect(TaskDetailRules.databaseStateOf(task({ flags: ["active"] }))).toBe(
      "doing",
    );
    expect(TaskDetailRules.databaseStateOf(task({}))).toBe("todo");
  });
});

describe("TaskDetailRules.previewBlocks", () => {
  const blocks = parseMarkdown(
    "# Title\n\nFirst paragraph.\n\nSecond paragraph.\n\n## Plan\n\n- one",
  );

  it("keeps the title and paragraphs up to the first other block", () => {
    const preview = TaskDetailRules.previewBlocks(blocks);
    expect(preview.blocks).toHaveLength(3);
    expect(preview.more).toBe(true);
  });

  it("stops once the budget has shown, never inside a block", () => {
    const preview = TaskDetailRules.previewBlocks(blocks, 5);
    expect(preview.blocks).toHaveLength(2);
    expect(preview.more).toBe(true);
  });

  it("says nothing more when the page is all paragraphs", () => {
    const short = parseMarkdown("Only this.");
    expect(TaskDetailRules.previewBlocks(short).more).toBe(false);
  });
});

describe("TaskDetailRules ticket status and tone", () => {
  it("gives Jira's status only for a synced Jira key", () => {
    const jira = new Map([["KF-1", "In Review"]]);
    expect(TaskDetailRules.ticketStatusOf("KF-1", "jira", jira)).toBe(
      "In Review",
    );
    expect(TaskDetailRules.ticketStatusOf("KF-1", "monday", jira)).toBeNull();
  });

  it("groups a status's words into a tone", () => {
    expect(TaskDetailRules.ticketTone("Blocked")).toBe("blocked");
    expect(TaskDetailRules.ticketTone("Resolved")).toBe("done");
    expect(TaskDetailRules.ticketTone("In Progress")).toBe("moving");
    expect(TaskDetailRules.ticketTone("Backlog")).toBe("waiting");
  });
});

describe("TaskDetailRules.pullFacts", () => {
  const pull = (over: Partial<PullRequest>) =>
    ({ repo: "o/r", number: 1, state: "open", ...over }) as PullRequest;

  it("joins review, checks and conflicts in words", () => {
    expect(
      TaskDetailRules.pullFacts(
        pull({ review: "approved", checks: "failure", conflicts: true }),
      ),
    ).toBe("approved · checks failing · conflicts");
  });

  it("gives nothing when nothing is known", () => {
    expect(TaskDetailRules.pullFacts(pull({}))).toBe("");
  });
});
