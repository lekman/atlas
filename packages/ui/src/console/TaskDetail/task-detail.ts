// biome-ignore-all lint/style/noNonNullAssertion: baseline in architecture.json
import { inlineText, type Block } from "@atlas/core/markdown";

import type { PullRequest } from "../../sidebar/details/pulls";
import type { WorkItem } from "../../sidebar/worklist/model";
import {
  DATABASE_STATE_WORDS,
  PREVIEW_CHARACTERS,
  type DatabaseState,
} from "./types";

/** The rules behind one task in full: its state, ticket and page preview. */
export class TaskDetailRules {
  /**
   * The task's state in the task database. Older worklists carry only the
   * done mark and the `active` flag, which stands for doing or review; that
   * reads as doing.
   */
  static databaseStateOf(task: WorkItem): DatabaseState {
    if (task.state && task.state in DATABASE_STATE_WORDS)
      return task.state as DatabaseState;
    if (task.done) return "done";
    const flags = task.flags ?? [];
    if (flags.includes("merged")) return "merged";
    if (flags.includes("approved")) return "approved";
    return flags.includes("active") ? "doing" : "todo";
  }

  /**
   * The start of a details page: its title, if it opens with one, then whole
   * paragraphs until the first heading, list, table or other block, or until
   * about PREVIEW_CHARACTERS have shown. Text is never cut inside a block.
   * `more` says whether anything was left out.
   */
  static previewBlocks(
    blocks: readonly Block[],
    budget = PREVIEW_CHARACTERS,
  ): { blocks: Block[]; more: boolean } {
    const out: Block[] = [];
    let i = 0;
    if (blocks[0]?.type === "heading") out.push(blocks[i++]!);
    let shown = 0;
    while (i < blocks.length && shown < budget) {
      const block = blocks[i]!;
      if (block.type !== "paragraph") break;
      out.push(block);
      shown += inlineText(block.children).length;
      i++;
    }
    return { blocks: out, more: i < blocks.length };
  }

  /**
   * The ticket's own status, for its badge: Jira's status when the Jira sync
   * has the issue, otherwise none.
   */
  static ticketStatusOf(
    key: string | undefined,
    system: string | null,
    jiraStatuses: ReadonlyMap<string, string> | null | undefined,
  ): string | null {
    return (system === "jira" && key && jiraStatuses?.get(key)) || null;
  }

  /** The badge's colour group, from the status's words. */
  static ticketTone(status: string): "blocked" | "done" | "moving" | "waiting" {
    if (/block|reject/i.test(status)) return "blocked";
    if (/done|complete|closed|resolved/i.test(status)) return "done";
    if (/progress|review|test|dev/i.test(status)) return "moving";
    return "waiting";
  }

  /** A pull request's review, checks and conflicts, in one line of words. */
  static pullFacts(pull: PullRequest): string {
    const review =
      pull.review === "approved"
        ? "approved"
        : pull.review === "changes_requested"
          ? "changes requested"
          : pull.review === "review_required"
            ? "review required"
            : null;
    const checks =
      pull.checks === "success"
        ? "checks passing"
        : pull.checks === "failure" || pull.checks === "error"
          ? "checks failing"
          : pull.checks === "pending" || pull.checks === "expected"
            ? "checks running"
            : null;
    return [review, checks, pull.conflicts ? "conflicts" : null]
      .filter(Boolean)
      .join(" · ");
  }
}

/** The task's database state; kept under its old name for existing callers. */
export const databaseStateOf = TaskDetailRules.databaseStateOf;
/** The start of a details page; kept under its old name for existing callers. */
export const previewBlocks = TaskDetailRules.previewBlocks;
/** The ticket's own status; kept under its old name for existing callers. */
export const ticketStatusOf = TaskDetailRules.ticketStatusOf;
/** The badge's colour group; kept under its old name for existing callers. */
export const ticketTone = TaskDetailRules.ticketTone;
