/** The shapes of a request to Commander, and the fixed lists that check one. */

/** What a request asks of Commander. */
export type RequestAction =
  | "status"
  | "execute"
  | "plan"
  | "done"
  | "move"
  | "answer"
  | "triage"
  | "intention";

/** Commander's suggested grade for one task, from a triage request. */
export interface TriageSuggestion {
  ref: string;
  value: string;
  effort: string;
  why?: string;
}

/** The business values a triage suggestion may carry. */
export const SUGGESTED_VALUES: ReadonlySet<string> = new Set([
  "negative",
  "none",
  "low",
  "medium",
  "high",
  "veryHigh",
]);
/** The efforts a triage suggestion may carry. */
export const SUGGESTED_EFFORTS: ReadonlySet<string> = new Set([
  "XS",
  "S",
  "M",
  "L",
  "XL",
]);

/** Where a request stands, from sending to done or failed. */
export type RequestState =
  | "sending"
  | "queued"
  | "forwarded"
  | "received"
  | "asked"
  | "answered"
  | "dispatched"
  | "waiting"
  | "done"
  | "failed";

/** One request to Commander, as the sidebar keeps it. */
export interface CommanderRequest {
  id: string;
  /** The task's reference, or `monday:<key>` for a tracker item. */
  ref: string;
  action: RequestAction;
  title?: string;
  state: RequestState;
  summary?: string;
  worker?: string | null;
  requestedAt: string;
  updatedAt?: string;
  /** Sent through the phone inbox rather than the local server. */
  via?: "inbox";
  /** For an answer: what the operator chose or wrote, to show back to them. */
  answer?: { choice?: string; text?: string; always?: boolean };
  /** For a triage request: Commander's suggested grades, once it answers. */
  suggestions?: TriageSuggestion[];
}

/** States in which a request is still open, and the task's actions wait for it. */
export const OPEN_STATES: ReadonlySet<RequestState> = new Set([
  "sending",
  "queued",
  "forwarded",
  "received",
  "asked",
  "dispatched",
  "waiting",
]);

/** The states an update from Commander or the inbox may set. */
export const KNOWN_STATES: ReadonlySet<string> = new Set([
  "queued",
  "forwarded",
  "received",
  "asked",
  "answered",
  "dispatched",
  "waiting",
  "done",
  "failed",
]);

/** The actions an update may name; any other reads as status. */
export const REQUEST_ACTIONS: ReadonlySet<string> = new Set([
  "execute",
  "plan",
  "done",
  "move",
  "answer",
  "triage",
  "intention",
]);
