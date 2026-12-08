import type { AskAnswer } from "../../sidebar/AskForm";
import type { WaitingItem } from "../../sidebar/waiting/model";

/** One ask on the beam, with the client it belongs to, if any. */
export interface BeamRow {
  item: WaitingItem;
  /** The client key, or null when the ask names none. */
  client: string | null;
}

/** What the Beam list shows, and where it reports the reader's choices. */
export interface BeamListProps {
  /** What waits on the operator, or null before the host answered. */
  rows: readonly BeamRow[] | null;
  /** Why the asks could not all be read, in words. */
  notes?: readonly string[];
  operator: string;
  systemName(client: string): string;
  clientOrder: readonly string[];
  scope: string | null;
  onScope?(): void;
  selectedKey: string | null;
  onSelect(item: WaitingItem): void;
  /** What happened to the last answer to an ask, in a few words, if one was sent. */
  answered?(item: WaitingItem): string | null;
  /** Completes an ask's task today; Done shows on each ask `canDone` accepts. */
  onDone?(item: WaitingItem): void;
  /** Whether an ask can be marked done: an ask that is a task in the task database. */
  canDone?(item: WaitingItem): boolean;
  /** The key of the ask being marked done now, or null; every Done waits while one runs. */
  completing?: string | null;
  /** The words in the search box. */
  query?: string;
  onQuery?(query: string): void;
  /** Whether asks already answered or dismissed show too. */
  showAnswered?: boolean;
  onShowAnswered?(show: boolean): void;
  now: Date;
}

/** One ask in full, and where its answer goes. */
export interface BeamDetailProps {
  item: WaitingItem;
  /** The client's name, or "Other". */
  clientName: string;
  operator: string;
  /** An answer is on its way: the buttons wait, and nothing else changes. */
  pending?: boolean;
  /** Why the last answer could not be sent, in words. */
  failed?: string | null;
  onSend(answer: AskAnswer): void;
  /** Completes the ask's task today, for an ask that is a task. */
  onDone?(): void;
  onDismiss?(): void;
  onCopy?(): void;
  /** Opens the task the ask is about, for a task's ask. */
  onOpenTask?(): void;
  now: Date;
}

/** The answer form's state: the choice and words for the whole ask, and for each part by its question. */
export interface BeamDraft {
  /** The option chosen, by label, `BeamAnswers.OTHER` for own words, or null. */
  choice: string | null;
  /** The own words, or the note with a choice. */
  text: string;
  /** Each part's choice, by its question text. */
  partChoice: Readonly<Record<string, string>>;
  /** Each part's own words, by its question text. */
  partWords: Readonly<Record<string, string>>;
}
