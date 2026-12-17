import { tasksMessages } from "../agent-questions";
import type { Configuration } from "../configuration";
import { passwordFromCommand } from "../task-database";

/** How answers to agents' questions reach them. */
export class MessageStartup {
  /** The api's `messages` option, when the tasks server is set. */
  static options({ messages }: Pick<Configuration, "messages">) {
    if (!messages) return {};
    const token = passwordFromCommand(messages.tokenCommand);
    return { messages: tasksMessages({ url: messages.url, token }) };
  }
}
