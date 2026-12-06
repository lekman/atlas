import { AskAnswers } from "./ask-answers";
import { type AskedQuestion, AskQuestions } from "./ask-questions";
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

/** Any other tool call in the chat: one line that opens to its input and output. */
export interface ToolCallLine {
  kind: "tool";
  /** The tool's name, such as "Bash". */
  name: string;
  /** What the call does, in one line, such as "Run the tests". */
  summary: string;
  /** Its input as indented JSON, or null when the host sent none. */
  input: string | null;
  /** Its result, or null while it runs or when the host sent none. */
  output: string | null;
  /** Whether it still runs: no result yet, and nothing the agent or the person wrote after it. */
  running: boolean;
  /** Whether its result is an error. */
  failed: boolean;
}

/**
 * A tool call and its result as one line of the chat. An AskUserQuestion
 * call whose input reads as questions becomes a question card with the
 * answers from its result; any other call, and a question call whose
 * input the host cut short, stays a folded tool line.
 */
export class ChatCalls {
  /** The line for a call; `last` says no message came after it, so a call with no result still runs. */
  static of(
    e: TranscriptEntry,
    result: TranscriptEntry | undefined,
    last: boolean,
    folder: string | null,
  ): QuestionCall | ToolCallLine {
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
    return {
      kind: "tool",
      name: e.tool || "Tool",
      summary: ChatCalls.inFolder(e.text, folder),
      input: e.input ?? null,
      output: result ? result.text : null,
      running: !result && last,
      failed: result?.isError === true,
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
