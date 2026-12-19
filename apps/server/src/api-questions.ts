/**
 * The question routes: list agents' questions, answer or close one, and
 * the digest that puts open questions first.
 */

import {
  type AgentQuestion,
  type AgentQuestionState,
  agentQuestionStates,
} from "@atlas/core";
import { z } from "zod/v4";

import type { QuestionService } from "./agent-questions";
import { json, jsonBody, problem } from "./api-reply";
import type { BackupWatcher } from "./backup-watcher";
import type { Dispatcher } from "./dispatcher";
import type { Caller } from "./identity";
import type { IdleWatcher } from "./idle-with-work";

/** An agent question's action routes: `/api/questions/<id>/answer` and `/close`. */
export const questionActionPath =
  /^\/api\/questions\/([a-z0-9][a-z0-9-]*)\/(answer|close)$/;

const AnswerBody = z
  .object({
    answer: z.string().min(1).max(1000).optional(),
    answers: z.record(z.string(), z.string().max(1000)).optional(),
    note: z.string().max(2000).optional(),
  })
  .strict();

const CloseBody = z
  .object({
    resolution: z.enum(["answered-elsewhere", "withdrawn"]),
    note: z.string().max(2000).optional(),
  })
  .strict();

/** The REST routes serve callers that may see every client. */
export const everything = () => true;

function isQuestionState(value: string): value is AgentQuestionState {
  return (agentQuestionStates as readonly string[]).includes(value);
}

/** An open agent question on the digest. A card carries its title, task and link only. */
export function questionDigestEntry(question: AgentQuestion) {
  return {
    kind: "question" as const,
    id: question.id,
    clientId: question.clientId,
    title: question.title,
    session: question.session.address,
    ...(question.taskId ? { taskId: question.taskId } : {}),
    cardOnly: question.cardOnly,
    ...(question.link ? { link: question.link } : {}),
    askedAt: question.askedAt,
  };
}

/** Who settles a question through the API: the person, a machine, or Atlas. */
function settledBy(caller: Caller): string {
  if (caller.kind === "person") return caller.login;
  if (caller.kind === "machine") return `machine:${caller.machine.id}`;
  return "atlas";
}

/**
 * Answers or closes an agent's question. The first answer wins: a later
 * one is a 409 that says when and by whom the question was settled.
 */
export async function questionAction(
  questions: QuestionService,
  request: Request,
  id: string,
  action: "answer" | "close",
  caller: Caller,
): Promise<Response> {
  const read = await jsonBody(request);
  if ("problem" in read) return read.problem;
  const by = settledBy(caller);
  const parsed =
    action === "answer"
      ? AnswerBody.safeParse(read.body)
      : CloseBody.safeParse(read.body);
  if (!parsed.success)
    return problem(400, "the body does not match", parsed.error.issues);
  const change =
    action === "answer"
      ? questions.answer(
          id,
          { ...(parsed.data as z.infer<typeof AnswerBody>), by },
          everything,
        )
      : questions.close(
          id,
          { ...(parsed.data as z.infer<typeof CloseBody>), by },
          everything,
        );
  if ("refusal" in change)
    return problem(
      change.refusal.reason === "missing"
        ? 404
        : change.refusal.reason === "conflict"
          ? 409
          : 400,
      change.refusal.message,
    );
  return json(change.question);
}

/** `GET /api/questions`: every question, or those in the `?state=` list. */
export function listQuestions(questions: QuestionService, url: URL): Response {
  const state = url.searchParams.get("state");
  const states = state
    ? state.split(",").filter((value) => isQuestionState(value))
    : undefined;
  return json(questions.list(states ? { states } : {}, everything));
}

/**
 * `GET /api/digest`: agents' open questions first, oldest first; then
 * agents idle with open work, longest first; then a failing backup; then
 * the alerts the dispatcher left for a digest, newest first.
 */
export function digest(
  questions: QuestionService,
  {
    idle,
    dispatcher,
    backup,
  }: { idle?: IdleWatcher; dispatcher?: Dispatcher; backup?: BackupWatcher },
): Response {
  return json([
    ...questions
      .list({ states: ["open"] }, everything)
      .map(questionDigestEntry),
    ...(idle?.digest() ?? []),
    ...(backup?.digest() ?? []),
    ...(dispatcher?.digest() ?? []).map((entry) => ({
      kind: "alert" as const,
      ...entry,
    })),
  ]);
}
