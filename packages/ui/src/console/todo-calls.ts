/** Where one item of an agent's todo list stands. */
export type TodoState = "pending" | "in_progress" | "completed";

/** One item of a TodoWrite call's list. */
export interface TodoItem {
  /** What is to be done, as the agent wrote it. */
  content: string;
  state: TodoState;
}

/** How far a todo list has come. */
export interface TodoCounts {
  total: number;
  completed: number;
  inProgress: number;
}

const STATES: readonly string[] = ["pending", "in_progress", "completed"];

/** One item from the input, or null when it has no words. */
const item = (value: unknown): TodoItem | null => {
  if (typeof value !== "object" || value === null) return null;
  const { content, status } = value as Record<string, unknown>;
  if (typeof content !== "string" || !content.trim()) return null;
  return {
    content: content.trim(),
    state:
      typeof status === "string" && STATES.includes(status)
        ? (status as TodoState)
        : "pending",
  };
};

/**
 * TodoWrite calls read from their input. Each call holds the agent's
 * whole list as it stands, so the newest call is the list now and every
 * earlier one is a step on the way. An item with a state the chat does
 * not know reads as pending.
 */
export class TodoCalls {
  /** The list in a TodoWrite call's input, or null when the input is not a list (the host cut it short). */
  static read(input: string | undefined): TodoItem[] | null {
    let value: unknown;
    try {
      value = JSON.parse(input ?? "");
      // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: the host cuts a long input short, and the chat then shows it as any other tool call
    } catch {
      return null;
    }
    const todos = (value as { todos?: unknown } | null)?.todos;
    if (!Array.isArray(todos)) return null;
    return todos.map(item).filter((t) => t !== null);
  }

  /** How many items there are, how many are done and how many are under way. */
  static counts(todos: readonly TodoItem[]): TodoCounts {
    return {
      total: todos.length,
      completed: todos.filter((t) => t.state === "completed").length,
      inProgress: todos.filter((t) => t.state === "in_progress").length,
    };
  }

  /** The list in one line, as its fold reads: "2 of 5 done, 1 in progress". */
  static summary(todos: readonly TodoItem[]): string {
    const { total, completed, inProgress } = TodoCalls.counts(todos);
    if (total === 0) return "Empty";
    const done = `${completed} of ${total} done`;
    return inProgress ? `${done}, ${inProgress} in progress` : done;
  }
}
