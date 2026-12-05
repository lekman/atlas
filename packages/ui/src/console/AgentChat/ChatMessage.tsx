import { Markdown } from "./Markdown";

/** What one message in the chat shows. */
export interface ChatMessageProps {
  /** you: what the person typed; agent: what the agent wrote. */
  from: "you" | "agent";
  /** The agent's name, which heads its messages. */
  agentName: string;
  /** When it was written, ISO 8601. */
  at: string;
  /** The message. The agent's is Markdown; the person's is shown as typed. */
  text: string;
}

/** The clock time of a message, such as "09:31", or nothing for a time it cannot read. */
const clock = (at: string) => {
  const date = new Date(at);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
};

/**
 * One message. The person's sit to the right in a hairline box on a faint
 * fill, under "You", and keep their own line breaks; the agent's run the
 * column's width with no box, under its name, drawn from Markdown. The
 * side, the box and the name each tell them apart, so none depends on
 * colour. The time is small, in the label colour, beside the name.
 */
export function ChatMessage({ from, agentName, at, text }: ChatMessageProps) {
  const who = from === "you" ? "You" : agentName;
  return (
    <div className="console-chat-message" data-from={from}>
      <p className="console-chat-who">
        <span>{who}</span>
        <time dateTime={at}>{clock(at)}</time>
      </p>
      {from === "you" ? (
        <p className="console-chat-typed">{text}</p>
      ) : (
        <Markdown text={text} />
      )}
    </div>
  );
}
