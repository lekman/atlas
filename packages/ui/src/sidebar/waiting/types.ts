/** The shapes of what waits on the operator, as `waiting_on_you` sends them. */
/** One answer the asker offers, as AskUserQuestion offers its options. */
export interface AskOption {
  label: string;
  /** What choosing it does. */
  description?: string;
  /** The asker's recommendation; listed first. */
  recommended?: boolean;
  /** The answer stands for all future asks like this one, not only this time. */
  always?: boolean;
}

/** One ask that waits on the operator, from any source. */
export interface WaitingItem {
  /**
   * `atlas`: a question an agent asked through Atlas, answered back through it.
   * `herdr`: an agent in a Herdr terminal that waits on the reader, read by the console.
   */
  kind: "task" | "commander" | "question" | "atlas" | "herdr";
  /** A task's reference, to open its details. */
  ref?: string;
  /** A Commander request's or question's id. */
  id?: string;
  /** The answers the asker offers, when it offered any. */
  options?: AskOption[];
  /** A task's client key. */
  customer?: string;
  /** The Commander worker that asks. */
  worker?: string;
  /** What is asked, as the source wrote it. */
  ask?: string;
  /** The latest state behind the ask, in a line or two. */
  reason?: string;
  /** A task's summary, so the ask can be judged without opening it. */
  detail?: string;
  /** A task's title. */
  title?: string;
  /** When it started waiting, ISO 8601. */
  since?: string;
  /**
   * A task on hold for the operator to do, not a question: it is chased
   * and done, never answered.
   */
  act?: boolean;
  /**
   * Waiting more than seven days: off the lists, still found by a search.
   * An ask about money or one only the operator can do never goes stale.
   */
  stale?: boolean;
  /**
   * An Atlas question of several parts: each with its own choices. The
   * answer names each part by its question text, exactly as here.
   */
  parts?: AskPart[];
  /**
   * For a Herdr ask: the terminal, and whether the agent paused mid-turn on
   * a question or a permission prompt, or finished its turn in a holding
   * pattern, with the items its last message hands the reader.
   */
  herdr?: {
    address: string;
    mode: "question" | "permission" | "holding";
    items?: string[];
  };
}

/** One part of a question that asks several things. */
export interface AskPart {
  question: string;
  header?: string;
  options: AskOption[];
}

/** The tool's answer, and the stored copy (`board/waiting`) with `storedAt`. */
export interface WaitingDoc {
  items: WaitingItem[];
  /** Sources that couldn't be read, each "<source>: <message>". */
  errors?: string[];
  storedAt?: string;
}
