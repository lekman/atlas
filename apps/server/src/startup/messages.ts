import { tasksMessages } from "../agent-questions";
import type { Configuration } from "../configuration";
import type { RelayingMessages } from "../question-relay";
import { passwordFromCommand } from "../task-database";

/** How answers to agents' questions reach them. */
export class MessageStartup {
  /** The api's `messages` option, when the tasks server is set. */
  static options(
    { messages }: Pick<Configuration, "messages">,
    environment: Record<string, string | undefined> = process.env,
  ) {
    if (!messages) return {};
    const token = passwordFromCommand(messages.tokenCommand);
    const relayTo = MessageStartup.relayTo(environment);
    const relaying: RelayingMessages = {
      ...tasksMessages({ url: messages.url, token }),
      ...(relayTo ? { relayTo } : {}),
    };
    return { messages: relaying };
  }

  /**
   * The session told about every new agent question: `ATLAS_QUESTIONS_TO`,
   * `commander` when unset, and none for `off`.
   */
  static relayTo(environment: Record<string, string | undefined>) {
    const value = environment.ATLAS_QUESTIONS_TO?.trim() || "commander";
    return value === "off" ? undefined : value;
  }
}
