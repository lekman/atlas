import { useMemo, useRef } from "react";

import { type ChatItem, ChatItems } from "../chat-items";
import { ChatPrompt } from "../chat-prompt";
import { useEndFollow } from "../end-follow";
import type { TranscriptEntry } from "../transcript";
import { ChatFold } from "./ChatFold";
import { ChatMessage } from "./ChatMessage";
import { CommandChip } from "./CommandChip";
import { CommandOutput } from "./CommandOutput";
import { FileEdit } from "./FileEdit";
import { FileWrite } from "./FileWrite";
import {
  type ChatAnswering,
  PermissionAnswer,
  QuestionCards,
} from "./QuestionCards";
import { TodoList } from "./TodoList";
import { ToolCall } from "./ToolCall";

/** What an agent's chat shows. */
export interface AgentChatProps {
  /** The agent's name, for its messages and the chat's name. */
  agentName: string;
  /** The transcript's steps, oldest first, or null before the first read. */
  entries: readonly TranscriptEntry[] | null;
  /** The terminal's working folder, taken off the front of paths in tool calls. */
  folder?: string | null;
  /** Whether the chat is on screen; shown again, it goes back to the newest message and follows. */
  shown?: boolean;
  /** Given while the terminal waits on a question or a permission prompt: the form that answers it. */
  answering?: ChatAnswering | null;
}

/** One line of the chat. */
function Item({
  item,
  agentName,
  answering,
}: {
  item: ChatItem;
  agentName: string;
  answering: ChatAnswering | null;
}) {
  switch (item.kind) {
    case "you":
    case "agent":
      return (
        <ChatMessage
          from={item.kind}
          agentName={agentName}
          at={item.at}
          text={item.text}
        />
      );
    case "tool":
      return <ToolCall {...item} />;
    case "edit":
      return <FileEdit {...item} />;
    case "write":
      return <FileWrite {...item} />;
    case "todo":
      return <TodoList {...item} />;
    case "question":
      return <QuestionCards {...item} answering={answering} />;
    case "command":
      return <CommandChip name={item.name} args={item.args} />;
    case "output":
      return <CommandOutput {...item} />;
    case "thinking":
      return <ChatFold label="Thinking" text={item.text} />;
    default:
      return <ChatFold label={item.label} text={item.text} />;
  }
}

/**
 * The Claude session behind an agent's terminal, as a chat: the person's
 * messages and the agent's, each tool call folded to one line, each
 * edit as a diff, each written file as code, the agent's todo list, each
 * question the agent asks as a card, local slash commands with what they
 * printed, and thinking and notices folded small. While the terminal
 * waits on a question, its call shows the answer form; on a permission
 * prompt, the form sits under the running tool call, or at the end when
 * the transcript does not show that call yet, and keeps what was typed
 * when it moves. The newest message is at
 * the bottom, and the chat keeps to it while the reader is there, also
 * when a form appears;
 * scrolled up, it waits, and shown again after a look at Plan, it goes
 * back to the end. The transcript is only ever drawn as text and as
 * elements the chat builds, so nothing in it can run in the page.
 */
export function AgentChat({
  agentName,
  entries,
  folder = null,
  shown = true,
  answering = null,
}: AgentChatProps) {
  const items = useMemo(
    () => (entries ? ChatItems.from(entries, folder) : null),
    [entries, folder],
  );
  const box = useRef<HTMLDivElement>(null);
  const on = ChatPrompt.place(items, answering?.form.mode === "permission");
  const waiting = answering?.form.waiting ?? null;
  const content = useMemo(() => [items, on, waiting], [items, on, waiting]);
  const onScroll = useEndFollow(box, shown, content);
  const prompt =
    answering && on !== null ? (
      <PermissionAnswer
        answering={answering}
        draft={`${agentName}\n${waiting}`}
      />
    ) : null;
  return (
    <div
      ref={box}
      className="console-chat"
      role="log"
      aria-label={`Conversation with ${agentName}`}
      // biome-ignore lint/a11y/noNoninteractiveTabindex: a scrolled box must be reachable by keyboard to scroll it.
      tabIndex={0}
      onScroll={onScroll}
    >
      {items === null ? (
        <p className="console-note">Reading the conversation…</p>
      ) : items.length === 0 ? (
        <p className="console-note">Nothing said in this session yet.</p>
      ) : (
        <ol className="console-chat-list">
          {items.map((item) => (
            <li key={item.id} data-kind={item.kind}>
              <Item item={item} agentName={agentName} answering={answering} />
              {item.id === on ? prompt : null}
            </li>
          ))}
        </ol>
      )}
      {on === "" ? prompt : null}
    </div>
  );
}
