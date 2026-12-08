/**
 * One Claude Code session file, `<pid>.json`. The file is Claude Code's
 * internal state, not a documented interface, so it is read leniently: only
 * the fields Atlas uses are kept, every other field is dropped, and a field
 * of the wrong type is left out.
 */
import { z } from "zod/v4";

/** A session status as Claude Code writes it. */
export const sessionStatuses = ["busy", "waiting", "idle"] as const;

/** One of the three session statuses Atlas keeps. */
export type SessionStatus = (typeof sessionStatuses)[number];

/**
 * Newer Claude Code versions write more states than the three Atlas keeps:
 * "running" while it works, "requires_action" while a permission prompt or
 * question waits in the session, and "shell" at an idle prompt. Each maps to
 * the nearest of the three, so those files are read instead of skipped.
 */
const STATUS_ALIASES: Readonly<Record<string, SessionStatus>> = {
  busy: "busy",
  running: "busy",
  waiting: "waiting",
  requires_action: "waiting",
  idle: "idle",
  shell: "idle",
};

const SessionStatusField = z.string().transform((value, context) => {
  const status = Object.hasOwn(STATUS_ALIASES, value)
    ? STATUS_ALIASES[value]
    : undefined;
  if (!status) {
    context.addIssue({ code: "custom", message: "not a session status" });
    return z.NEVER;
  }
  return status;
});

/** The largest time, in milliseconds either side of 1970, that a `Date` can hold. */
const MAX_TIME = 8.64e15;

/** A time in milliseconds since 1970, dropped when a `Date` cannot hold it. */
const Time = z
  .number()
  .min(-MAX_TIME)
  .max(MAX_TIME)
  .optional()
  .catch(undefined);

/** The fields Atlas reads from a session file. Everything else is dropped. */
const SessionFileShape = z.object({
  pid: z.number().int().positive().optional().catch(undefined),
  name: z.string().optional().catch(undefined),
  status: SessionStatusField,
  sessionId: z.string().optional().catch(undefined),
  statusUpdatedAt: Time,
  entrypoint: z.string().optional().catch(undefined),
  cwd: z.string().optional().catch(undefined),
  startedAt: Time,
  toolCalls: z.number().int().nonnegative().optional().catch(undefined),
  lastCallAt: Time,
});

/** One live Claude Code session, as Atlas keeps it. */
export interface Session {
  pid: number;
  /** The name other sessions address it by, trimmed; absent when it has none. */
  name?: string;
  status: SessionStatus;
  sessionId?: string;
  /** When the status last changed, in milliseconds since 1970; 0 when unknown. */
  statusUpdatedAt: number;
  entrypoint?: string;
  /** The folder the session runs in. Used to find its transcript; never logged or reported. */
  cwd?: string;
  /** When the process started, in milliseconds since 1970. */
  startedAt?: number;
  /** How many tool calls the session has made, as Claude Code counts them. */
  toolCalls?: number;
  /** When its latest tool call ran, in milliseconds since 1970. */
  lastCallAt?: number;
}

/**
 * A session file's text as a session, or `undefined` when it is not JSON
 * or has another shape. `filePid` is the process id from the file name,
 * used when the file holds none.
 */
export function parseSessionFile(
  text: string,
  filePid: number,
): Session | undefined {
  let value: unknown;
  try {
    value = JSON.parse(text);
    // biome-ignore lint/plugin/@lekman/biome-config/catch-returns-fallback: a half-written file is normal while Claude Code writes it; readSessionDirectory counts it as skipped in health, and a log line per poll would flood the log
  } catch {
    return undefined;
  }
  const parsed = SessionFileShape.safeParse(value);
  if (!parsed.success) return undefined;
  const pid = parsed.data.pid ?? filePid;
  if (!Number.isSafeInteger(pid) || pid < 1) return undefined;
  const name = parsed.data.name?.trim();
  return {
    pid,
    ...(name ? { name } : {}),
    status: parsed.data.status,
    ...(parsed.data.sessionId ? { sessionId: parsed.data.sessionId } : {}),
    statusUpdatedAt: parsed.data.statusUpdatedAt ?? 0,
    ...(parsed.data.entrypoint ? { entrypoint: parsed.data.entrypoint } : {}),
    ...(parsed.data.cwd ? { cwd: parsed.data.cwd } : {}),
    ...(parsed.data.startedAt !== undefined
      ? { startedAt: parsed.data.startedAt }
      : {}),
    ...(parsed.data.toolCalls !== undefined
      ? { toolCalls: parsed.data.toolCalls }
      : {}),
    ...(parsed.data.lastCallAt !== undefined
      ? { lastCallAt: parsed.data.lastCallAt }
      : {}),
  };
}
