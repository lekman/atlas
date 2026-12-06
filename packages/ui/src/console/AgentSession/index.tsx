import { AgentChat } from "../AgentChat";
import type { ChatAnswering } from "../AgentChat/QuestionCards";
import type { TerminalSource } from "../agent-view";
import type { TranscriptEntry } from "../transcript";
import { TurnStats } from "../turn-stats";
import { SessionInput, type SessionInputProps } from "./SessionInput";
import { TerminalScreen } from "./TerminalScreen";

/** How the last read of a terminal went: live, waiting for its first answer, or not reachable. */
export interface SessionRead {
  /** live: read on time; waiting: no answer yet; unreachable: the last read failed. */
  state: "live" | "waiting" | "unreachable";
  /** Why the terminal is not reachable, in words. */
  reason?: string | null;
}

/** The terminal's screen as the console last read it. */
export interface SessionScreen extends SessionRead {
  /** The screen's text, cleaned, or null before the first read. */
  text: string | null;
}

/** The Claude session behind the terminal as the console last read it. */
export interface SessionChat extends SessionRead {
  /** The transcript's steps, oldest first, or null before the first read. */
  entries: readonly TranscriptEntry[] | null;
}

/** What an agent's session shows and does. */
export interface AgentSessionProps extends Omit<
  SessionInputProps,
  "agentName"
> {
  /** The agent's name, for the view's and the input's names. */
  agentName: string;
  /** The terminal it runs in, such as "server/t8". */
  address: string;
  /** The screen as last read; shown when `source` is screen. */
  screen: SessionScreen;
  /** The conversation as last read; shown when `source` is chat. */
  chat?: SessionChat | null;
  /** What the view draws: the chat, or the plain screen. */
  source?: TerminalSource;
  /** Whether the terminal has no Claude transcript, which is why the screen shows. */
  noTranscript?: boolean;
  /** The terminal's working folder, taken off the front of paths in tool calls. */
  folder?: string | null;
  /** Whether the Terminal view is on screen; shown again, it goes to the end and follows, even after the reader scrolled up. */
  shown?: boolean;
  /** Given while the terminal waits on a question: the chat's card for it answers it. */
  answering?: ChatAnswering | null;
}

/**
 * An agent's live terminal, read through Herdr. It shows the Claude
 * session behind the terminal as a chat (`AgentChat`), or, for a terminal
 * with no Claude transcript and behind the Screen switch, the plain
 * screen (`TerminalScreen`). Under it, the box to write the agent. Its
 * address, state and the Screen switch show in the page's header row
 * (`SessionState`), so the view gets the height.
 */
export function AgentSession({
  agentName,
  address,
  screen,
  chat = null,
  source = "chat",
  noTranscript = false,
  folder = null,
  shown = true,
  answering = null,
  ...input
}: AgentSessionProps) {
  const showsChat = source === "chat" && chat !== null;
  const read: SessionRead = showsChat ? chat : screen;
  return (
    <section className="console-session" aria-label={`Terminal · ${address}`}>
      {noTranscript ? (
        <p className="console-note console-session-reason">
          This terminal has no Claude transcript, so it shows the screen.
        </p>
      ) : null}
      {read.state === "unreachable" ? (
        <p className="console-note console-session-reason">
          {read.reason ?? "The dashboard host did not answer."}
        </p>
      ) : null}
      {showsChat ? (
        <AgentChat
          agentName={agentName}
          entries={chat.entries}
          folder={folder}
          shown={shown}
          answering={answering}
        />
      ) : (
        <TerminalScreen
          agentName={agentName}
          text={screen.text}
          shown={shown}
        />
      )}
      <SessionInput
        agentName={agentName}
        turn={TurnStats.last(chat?.entries ?? [])}
        {...input}
      />
    </section>
  );
}
