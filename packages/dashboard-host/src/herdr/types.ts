/** One question of an AskUserQuestion call, as the console shows it. */
export interface WaitingQuestion {
  question: string;
  header: string;
  multiSelect: boolean;
  options: { label: string; description: string }[];
}

/** A permission prompt's rows for the console (Python's `permission_detail`), or nothing. */
export interface PermissionDetail {
  /** Each row's label, as the screen shows it. */
  options?: string[];
  /** "No, and tell Claude what to do differently" when a row takes your own words, else null. */
  otherOption?: string | null;
}

/**
 * What Herdr's reading tools ask of the dialogs a terminal shows, which the
 * answering side reads (Python's `herdr.permission_detail`,
 * `herdr.screen_question` and `herdr_ask.waiting_questions`).
 */
export interface PromptReader {
  /** A permission prompt's rows from `hc read`; {} when the screen cannot be read or shows none. */
  permissionDetail(address: string): Promise<PermissionDetail>;
  /** The question the terminal's screen shows, for a call its transcript does not hold yet; null when none or unreadable. */
  screenQuestion(address: string): Promise<WaitingQuestion | null>;
  /** The questions of the AskUserQuestion call that has no result yet, from `herdr_thread` entries with detail; null when none. */
  waitingQuestions(
    entries: readonly Record<string, unknown>[],
  ): WaitingQuestion[] | null;
}
