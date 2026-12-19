// biome-ignore-all lint/suspicious/noConfusingVoidType: baseline in architecture.json
import type { DetailsState } from "../../sidebar/DetailsView";
import type { TrackerSystem } from "../../sidebar/details/model";
import type { PullRequest, PullsDoc } from "../../sidebar/details/pulls";
import type { WorkItem } from "../../sidebar/worklist/model";
import type { Range } from "../missions";

/** The business values a task can be graded with, highest first. */
export const VALUE_CHOICES = [
  "veryHigh",
  "high",
  "medium",
  "low",
  "none",
  "negative",
] as const;

/** The effort sizes a task can be graded with, smallest first. */
export const EFFORT_CHOICES = ["XS", "S", "M", "L", "XL"] as const;

/** A change to a task's grade: a new value or effort, or null to clear it. */
export type GradeChange = {
  value?: (typeof VALUE_CHOICES)[number] | null;
  effort?: (typeof EFFORT_CHOICES)[number] | null;
};

/** A task's state in the task database. */
export type DatabaseState =
  | "todo"
  | "doing"
  | "review"
  | "approved"
  | "merged"
  | "done"
  | "dropped";

/** Each database state in the words the Status dropdown shows. */
export const DATABASE_STATE_WORDS: Record<DatabaseState, string> = {
  todo: "To do",
  doing: "Doing",
  review: "In review",
  approved: "Approved",
  merged: "Merged",
  done: "Done",
  dropped: "Dropped",
};

/** About how much of a details page shows before Read more, in characters. */
export const PREVIEW_CHARACTERS = 600;

/** Each Eisenhower quadrant in the words the Quadrant fact shows. */
export const QUADRANT_WORDS: Record<string, string> = {
  "Q1-do-now": "Q1, do now",
  "Q2-schedule": "Q2, schedule",
  "Q3-minimise": "Q3, minimise",
  "Q4-drop": "Q4, drop",
  unsized: "Ungraded",
};

/** Each pull request state in the words its row shows. */
export const PULL_STATE_WORDS: Record<PullRequest["state"], string> = {
  open: "Open",
  draft: "Draft",
  merged: "Merged",
  closed: "Closed",
};

/** The task's tracker ticket, as its Ticket fact shows it. */
export interface TicketFact {
  /** The ticket's key, such as a Jira issue key. */
  key: string;
  /** The tracker the key belongs to. */
  system: TrackerSystem;
  /** The ticket in its tracker, when there is a safe link. */
  url: string | null;
  /** The tracker's own status, when it is known. */
  status: string | null;
}

/** What one task in full draws from, and the actions it reports. */
export interface TaskDetailProps {
  /** The task shown. */
  task: WorkItem;
  /** The system's name, for the task's client key. */
  systemName: string;
  /** The task's details page from the vault, as far as it has been read. */
  details: DetailsState;
  /** The task's pull requests, or null before any answer. */
  pulls: PullsDoc | null;
  /** Whether the pull requests are a stored copy rather than live. */
  pullsCopy?: boolean;
  /** Still looking for the task's pull requests: the section shows a shimmer. */
  pullsLoading?: boolean;
  /** The monday.com key prefix, to tell its keys from Jira's. */
  mondayPrefix?: string;
  /** Jira's status for each synced issue key, from the Jira sync. */
  jiraStatuses?: ReadonlyMap<string, string> | null;
  /** Commander's latest request about the task, in one line, if any. */
  request?: string | null;
  /** Why Commander actions are off, while a request is still open. */
  commanderBusy?: string | null;
  /** The ranges the task can move to. */
  moves: readonly Range[];
  /** The time now, for how old a stored copy is. */
  now: Date;
  /** Marks a task from Dashboard.md done; database tasks use `onState`. */
  onDone(task: WorkItem): void;
  /** Sets a database task's state; gives null once saved, or why it failed. */
  onState?(
    task: WorkItem,
    state: DatabaseState,
  ): Promise<string | null | undefined> | void;
  /** Moves the task to another range. */
  onMove(task: WorkItem, to: Range): void;
  /** Asks the task's owner where it stands. */
  onStatus(task: WorkItem): void;
  /** Dispatches the task to its owner. */
  onExecute(task: WorkItem): void;
  /** Sets or clears (null) a database task's business value or effort, from the Grade selectors. */
  onAssess?(
    task: WorkItem,
    change: GradeChange,
  ): Promise<string | null | undefined> | void;
  /** Asks Commander for a details page with a test plan. Offered only when there is none. */
  onPlan?(task: WorkItem): void;
  /** Copies a reference to the task. */
  onCopyReference(task: WorkItem): void;
  /** Opens the agent that claimed the task in Agents, when Atlas knows it. */
  onOpenAgent?(): void;
  /** The claiming agent's own name; the task database keeps claims in lower case. */
  agentName?: string;
}
