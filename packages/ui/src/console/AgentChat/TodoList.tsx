import { useId, useState } from "react";

import { TodoCalls, type TodoItem, type TodoState } from "../todo-calls";
import { CallLine } from "./CallLine";
import { CallResult } from "./CallResult";

/** What a TodoWrite call in the chat shows. */
export interface TodoListProps {
  /** The agent's list as the call wrote it. */
  todos: readonly TodoItem[];
  /** Whether it is the newest list in the chat, which starts open; earlier lists start folded. */
  latest: boolean;
  /** Whether the host sent only the first items of the list. */
  cut: boolean;
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether it still runs. */
  running: boolean;
  /** Whether its result is an error. */
  failed: boolean;
}

/** The mark and the word for each state. The mark is decoration; the word says it. */
const STATE: Record<TodoState, { mark: string; word: string }> = {
  completed: { mark: "✓", word: "Done" },
  in_progress: { mark: "●", word: "In progress" },
  pending: { mark: "○", word: "To do" },
};

/**
 * A TodoWrite call as the agent's checklist: each item with a mark and a
 * word for where it stands, Done, In progress or To do, so the state
 * never rests on the mark or its colour alone. Done and in progress take
 * mint, the theme's running and done hue; to do stays in the label grey.
 * The newest list in the chat is open; each earlier list folds to one
 * line, "Todo list · 2 of 5 done", and opens on a press. A list the
 * host cut short shows its first items and says the rest were left out.
 */
export function TodoList({
  todos,
  latest,
  cut,
  output,
  running,
  failed,
}: TodoListProps) {
  // A press holds only while the list is as new as it was then, so a list folds when a newer one arrives.
  const [choice, setChoice] = useState<{
    open: boolean;
    latest: boolean;
  } | null>(null);
  const open = choice?.latest === latest ? choice.open : latest;
  const id = useId();
  const summary = `${TodoCalls.summary(todos)}${cut ? ", cut short" : ""}`;
  const state = failed ? "Failed" : running ? "Running" : null;
  return (
    <div className="console-chat-tool" data-failed={failed || undefined}>
      <CallLine
        name="Todo list"
        summary={summary}
        state={state}
        open={open}
        controls={id}
        onToggle={() => setChoice({ open: !open, latest })}
      />
      {open ? (
        <div className="console-chat-tool-detail" id={id}>
          {todos.length === 0 && !cut ? (
            <p className="console-note">The agent cleared its list.</p>
          ) : null}
          <ul className="console-chat-todos" hidden={todos.length === 0}>
            {todos.map((todo, i) => (
              <li
                // biome-ignore lint/suspicious/noArrayIndexKey: one call's list never moves.
                key={i}
                className="console-chat-todo"
                data-state={todo.state}
              >
                <span className="console-chat-todo-mark" aria-hidden="true">
                  {STATE[todo.state].mark}
                </span>
                <span className="console-chat-todo-word">
                  {STATE[todo.state].word}
                </span>
                <span className="console-chat-todo-content">
                  {todo.content}
                </span>
              </li>
            ))}
          </ul>
          {cut ? (
            <p className="console-note">
              This list is too long to send whole, so only its first items show.
            </p>
          ) : null}
          {failed ? <CallResult output={output} /> : null}
        </div>
      ) : null}
    </div>
  );
}
