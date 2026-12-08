/**
 * Live agent status from the Claude Code sessions on this machine. Set
 * `ATLAS_SESSIONS_DIR` to the folder where Claude Code keeps one file per
 * live session (`~/.claude/sessions`); without it the reader is off and
 * the server behaves as before.
 *
 * Claude Code writes `<pid>.json` for each session it runs, and a file that
 * is half written or has another shape is skipped for that poll. When files
 * exist and none of them has the expected shape, health reports it and
 * nothing is changed.
 *
 * Each poll matches the live sessions to agents:
 *
 * - A session matches an agent when its trimmed name equals the agent's id
 *   or name, without regard to case (exact), or starts with the id or name
 *   followed by "-" (prefix: roster "Example" is session "example-69").
 *   Exact beats prefix, and a longer prefix beats a shorter one. A session
 *   that matches two agents equally is ambiguous: counted, never applied.
 * - Of several live sessions on one agent, the most active wins (busy, then
 *   waiting, then idle), then the most recent status change.
 * - A status change is recorded only when the session's state changes, and
 *   only when the agent's status then differs, as a `status-change` event
 *   through the same path as `POST /api/events`. A status an agent reported
 *   itself through MCP stays until its session's state next changes.
 * - A session that matches no agent is docked: it becomes an agent in the
 *   home client's group, and is removed again once it has been offline for
 *   the forget window, or once its name matches a roster agent.
 *
 * Usage limits: a limit hit after the process started puts the session in
 * the `limited` state: its agent shows `blocked` with a fixed note ("Weekly
 * usage limit reached, resets 25 Oct 18:00"). A later reply, or the reset
 * time passing, ends it. A limit from before the process started belongs to
 * an earlier run, such as one under another account, and is ignored.
 */
import type { SessionHealth } from "./session-health";
import { pollSessions } from "./session-poll";
import {
  createReaderContext,
  type SessionConnection,
  type SessionReaderOptions,
} from "./session-reader-context";
import type { AgentSessionState } from "./session-state";

export { processIsAlive, readSessionDirectory } from "./session-directory";
export type { SessionRead } from "./session-directory";
export { dockedAgentId, dockedNote, sessionSlug } from "./session-docked";
export { parseSessionFile, sessionStatuses } from "./session-file";
export type { Session, SessionStatus } from "./session-file";
export { noSessionSource, type SessionHealth } from "./session-health";
export type { LimitedSession } from "./session-limit-signal";
export type { SessionFolder } from "./session-live";
export { matchSession, moreActive, type SessionMatch } from "./session-match";
export type {
  SessionConnection,
  SessionReaderOptions,
} from "./session-reader-context";
export type { AgentSessionState } from "./session-state";
export { transcriptPath } from "./session-transcript";

/** The live session reader the server polls. */
export interface SessionReader {
  /** Gives the reader the dataset and the record path. Nothing is applied until then. */
  connect(connection: SessionConnection): void;
  /** Reads the folder and applies what changed. Never throws. */
  poll(): void;
  health(): SessionHealth;
  /**
   * Each agent with a session on this machine, by agent id, as of the last
   * read; `undefined` before the first read and while reads fail, since
   * nothing is known then. An agent this machine has never seen a session
   * for is not in it.
   */
  agentSessions(): ReadonlyMap<string, AgentSessionState> | undefined;
  /** Calls `listener` when a docked agent was added or removed. Returns a way to stop. */
  subscribe(listener: () => void): () => void;
  /** Polls on a timer until `stop`. */
  start(): void;
  stop(): void;
}

/** A session reader for the folders in `options`, idle until `connect` and `start`. */
export function createSessionReader(
  options: SessionReaderOptions,
): SessionReader {
  const context = createReaderContext(options);
  const pollSeconds = options.pollSeconds ?? 5;
  let timer: ReturnType<typeof setInterval> | undefined;
  return {
    connect(next) {
      context.connection = next;
    },
    poll() {
      try {
        pollSessions(context);
      } catch {
        // `pollSessions` handles its own failures; this keeps a timer alive regardless.
      }
    },
    health: () => context.health,
    agentSessions: () => context.agentStates,
    subscribe(listener) {
      context.listeners.add(listener);
      return () => context.listeners.delete(listener);
    },
    start() {
      timer ??= setInterval(() => {
        try {
          pollSessions(context);
        } catch {
          // Reported through health by `pollSessions`.
        }
      }, pollSeconds * 1000);
    },
    stop() {
      if (timer !== undefined) clearInterval(timer);
      timer = undefined;
    },
  };
}
