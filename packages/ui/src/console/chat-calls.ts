import { AskAnswers } from "./ask-answers";
import { type AskedQuestion, AskQuestions } from "./ask-questions";
import {
  FileCalls,
  type FileEditInput,
  type FileWriteInput,
} from "./file-calls";
import { TodoCalls, type TodoItem } from "./todo-calls";
import type { TranscriptEntry } from "./transcript";

/** An AskUserQuestion call in the chat: a card for each question. */
export interface QuestionCall {
  kind: "question";
  /** The call's questions, one card each. */
  questions: AskedQuestion[];
  /** Each question's answer from the call's result, in order; null before it is answered. */
  answers: Array<string | null>;
  /** waiting: no result while the call runs; answered; declined: an error came back; unread: the host sent no result. */
  state: "waiting" | "answered" | "declined" | "unread";
  /** The call's input as the host sent it, behind Show input. */
  input: string;
  /** The result as the host sent it, or null. */
  output: string | null;
}

/** How a call came out: its result, whether it still runs, and whether it failed. */
export interface CallOutcome {
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether it still runs: no result yet, and nothing the agent or the person wrote after it. */
  running: boolean;
  /** Whether its result is an error. */
  failed: boolean;
}

/** Any other tool call in the chat: one line that opens to its input and output. */
export interface ToolCallLine extends CallOutcome {
  kind: "tool";
  /** The tool's name, such as "Bash". */
  name: string;
  /** What the call does, in one line, such as "Run the tests". */
  summary: string;
  /** Its input as indented JSON, or null when the host sent none. */
  input: string | null;
}

/** An Edit or MultiEdit call: the file, from the terminal's folder, and a diff for each change. */
export type FileEditCall = FileEditInput & CallOutcome;

/** A Write call: the file, from the terminal's folder, and its new content. */
export type FileWriteCall = FileWriteInput & CallOutcome;

/** A TodoWrite call: the agent's todo list as it stood. */
export interface TodoCall extends CallOutcome {
  kind: "todo";
  todos: TodoItem[];
  /** Whether no later TodoWrite call follows it in the chat, so it is the list now. */
  latest: boolean;
  /** Whether the host sent only the first items of the list. */
  cut: boolean;
}

/** Any tool call, as the chat draws it. */
export type ChatCall =
  | QuestionCall
  | ToolCallLine
  | FileEditCall
  | FileWriteCall
  | TodoCall;

/**
 * A tool call and its result as one line of the chat. An AskUserQuestion
 * call whose input reads as questions becomes a question card with the
 * answers from its result. An Edit or MultiEdit call shows its diff, a
 * Write call its new content, and a TodoWrite call its list, each the
 * part the host sent when it cut a long one at a line break. Any other
 * call, and one of these whose input is no longer JSON, stays a folded
 * tool line.
 */
export class ChatCalls {
  /** The line for a call; `last` says no message came after it, so a call with no result still runs. */
  static of(
    e: TranscriptEntry,
    result: TranscriptEntry | undefined,
    last: boolean,
    folder: string | null,
  ): ChatCall {
    const questions =
      e.tool === "AskUserQuestion" ? AskQuestions.read(e.input) : null;
    if (questions)
      return {
        kind: "question",
        questions,
        answers:
          result && !result.isError
            ? AskAnswers.read(result.text, questions)
            : questions.map(() => null),
        state: ChatCalls.questionState(result, last),
        input: e.input ?? "",
        output: result?.text ?? null,
      };
    const outcome: CallOutcome = {
      output: result ? result.text : null,
      running: !result && last,
      failed: result?.isError === true,
    };
    const cut = Array.isArray(e.inputCut) ? e.inputCut : [];
    const file = FileCalls.read(e.tool, e.input, cut);
    if (file)
      return {
        ...file,
        path: ChatCalls.inFolder(file.path, folder),
        ...outcome,
      };
    const todos = e.tool === "TodoWrite" ? TodoCalls.read(e.input) : null;
    if (todos)
      return {
        kind: "todo",
        todos,
        latest: false,
        cut: cut.includes("/todos"),
        ...outcome,
      };
    return {
      kind: "tool",
      name: e.tool || "Tool",
      summary: ChatCalls.inFolder(e.text, folder),
      input: e.input ?? null,
      ...outcome,
    };
  }

  /** Where a question call stands, from its result. */
  static questionState(
    result: TranscriptEntry | undefined,
    last: boolean,
  ): QuestionCall["state"] {
    if (result) return result.isError ? "declined" : "answered";
    return last ? "waiting" : "unread";
  }

  /** A path inside the folder, written from the folder: "/work/depot/a.ts" in /work/depot is "a.ts". */
  static inFolder(text: string, folder: string | null): string {
    if (!folder) return text;
    const root = folder.endsWith("/") ? folder : `${folder}/`;
    return text.startsWith(root) ? text.slice(root.length) : text;
  }
}
