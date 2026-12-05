import { useMemo, useRef } from "react";

import { type ChatItem, ChatItems } from "../chat-items";
import { useEndFollow } from "../end-follow";
import type { TranscriptEntry } from "../transcript";
import { ChatFold } from "./ChatFold";
import { ChatMessage } from "./ChatMessage";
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
}

/** One line of the chat. */
function Item({ item, agentName }: { item: ChatItem; agentName: string }) {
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
    case "thinking":
      return <ChatFold label="Thinking" text={item.text} />;
    default:
      return <ChatFold label={item.label} text={item.text} />;
  }
}

/**
 * The Claude session behind an agent's terminal, as a chat: the person's
 * messages and the agent's, each tool call folded to one line, and
 * thinking and notices folded small. The newest message is at the bottom,
 * and the chat keeps to it while the reader is there; scrolled up, it
 * waits, and shown again after a look at Plan, it goes back to the end.
 * The transcript is only ever drawn as text and as elements the chat
 * builds, so nothing in it can run in the page.
 */
export function AgentChat({
  agentName,
  entries,
  folder = null,
  shown = true,
}: AgentChatProps) {
  const items = useMemo(
    () => (entries ? ChatItems.from(entries, folder) : null),
    [entries, folder],
  );
  const box = useRef<HTMLDivElement>(null);
  const onScroll = useEndFollow(box, shown, items);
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
              <Item item={item} agentName={agentName} />
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
