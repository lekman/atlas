/** The shape of a question service and the options that build one. */
import type {
  AgentQuestion,
  AgentQuestionInput,
  AgentQuestionState,
  AnswerInput,
  CloseInput,
  Dataset,
  QuestionChange,
} from "@atlas/core";

import type { AtlasDatabase } from "./database";
import type { MessageApi } from "./message-api";
import type { ClientFilter } from "./question-ask";
import type { RecordEvent } from "./question-record";

/** What a question service needs: the database, how to record, and how to reach sessions. */
export interface QuestionServiceOptions {
  database: AtlasDatabase;
  /** Stores an event and streams it to every open view. */
  record: RecordEvent;
  /** The tasks server. Without it answers are kept and never sent. */
  messages?: MessageApi;
  now?: () => Date;
  newId?: () => string;
  log?: (line: string) => void;
}

/** Asking, answering, closing, reading and delivering agents' questions. */
export interface QuestionService {
  ask(
    input: AgentQuestionInput,
    dataset: Dataset,
    canSee: ClientFilter,
  ): QuestionChange;
  answer(id: string, input: AnswerInput, canSee: ClientFilter): QuestionChange;
  close(id: string, input: CloseInput, canSee: ClientFilter): QuestionChange;
  get(id: string): AgentQuestion | undefined;
  list(
    filter: { states?: AgentQuestionState[] },
    canSee: ClientFilter,
  ): AgentQuestion[];
  /** Sends answers not yet sent and reads delivery back. Never throws. */
  deliver(): Promise<void>;
  /** Runs `deliver` every `seconds` until `stop`. */
  start(seconds: number): void;
  stop(): void;
}
