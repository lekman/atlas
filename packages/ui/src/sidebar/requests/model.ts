// biome-ignore-all lint/plugin/@lekman/biome-config/logic-static-classes: baseline in architecture.json
// biome-ignore-all lint/plugin/@lekman/biome-config/logic-takes-now: baseline in architecture.json
/** Requests to Commander as the sidebar keeps them: read from an update, followed by ref, and stored at `board/commander` for other devices. */

import {
  type CommanderRequest,
  KNOWN_STATES,
  OPEN_STATES,
  REQUEST_ACTIONS,
  type RequestAction,
  type RequestState,
  SUGGESTED_EFFORTS,
  SUGGESTED_VALUES,
  type TriageSuggestion,
} from "./types";

export * from "./types";

/** A triage request's suggestions, each with a db: ref and grades from the fixed lists. */
export function readSuggestions(raw: unknown): TriageSuggestion[] | undefined {
  if (!Array.isArray(raw)) return undefined;
  const out: TriageSuggestion[] = [];
  for (const x of raw.slice(0, 80)) {
    if (!x || typeof x !== "object") continue;
    const { ref, value, effort, why } = x as Record<string, unknown>;
    if (
      typeof ref !== "string" ||
      !ref.startsWith("db:") ||
      typeof value !== "string" ||
      !SUGGESTED_VALUES.has(value) ||
      typeof effort !== "string" ||
      !SUGGESTED_EFFORTS.has(effort)
    )
      continue;
    out.push({
      ref,
      value,
      effort,
      ...(typeof why === "string" && why ? { why: why.slice(0, 240) } : {}),
    });
  }
  return out.length ? out : undefined;
}

/**
 * The parts of an update from Commander or the inbox the sidebar takes:
 * a known state, the action, a summary cut to 300 characters, the worker
 * and the time.
 */
export function pickUpdate(x: {
  state?: unknown;
  action?: unknown;
  summary?: unknown;
  worker?: unknown;
  updatedAt?: unknown;
  suggestions?: unknown;
}): Partial<CommanderRequest> {
  const suggestions = readSuggestions(x.suggestions);
  return {
    ...(suggestions ? { suggestions } : {}),
    ...(typeof x.state === "string" && KNOWN_STATES.has(x.state)
      ? { state: x.state as RequestState }
      : {}),
    ...(x.action
      ? {
          action: (typeof x.action === "string" && REQUEST_ACTIONS.has(x.action)
            ? x.action
            : "status") as RequestAction,
        }
      : {}),
    summary: String(x.summary ?? "").slice(0, 300),
    worker: x.worker ? String(x.worker) : null,
    updatedAt:
      typeof x.updatedAt === "string" ? x.updatedAt : new Date().toISOString(),
  };
}

/** A task's newest request. */
export function latestRequest(
  records: Readonly<Record<string, CommanderRequest>>,
  ref: string | undefined,
): CommanderRequest | null {
  if (!ref) return null;
  return (
    Object.values(records)
      .filter((r) => r.ref === ref)
      .sort((a, b) =>
        String(b.requestedAt).localeCompare(String(a.requestedAt)),
      )[0] ?? null
  );
}

/** A task's newest request, if it is still open. */
export function openRequest(
  records: Readonly<Record<string, CommanderRequest>>,
  ref: string | undefined,
): CommanderRequest | null {
  const r = latestRequest(records, ref);
  return r && OPEN_STATES.has(r.state) ? r : null;
}

/** The request line's tag colour: answered and done green, failed red, the rest grey. */
export const requestTone = (
  state: RequestState,
): "active" | "crit" | "neutral" =>
  state === "answered" || state === "done"
    ? "active"
    : state === "failed"
      ? "crit"
      : "neutral";

/**
 * Merges the stored copy into the sidebar's records: a stored request is
 * taken when it is new here or newer than the one held.
 */
export function mergeStored(
  records: Readonly<Record<string, CommanderRequest>>,
  stored: unknown,
): Record<string, CommanderRequest> | null {
  const items = (stored as { items?: unknown } | null)?.items;
  if (!Array.isArray(items)) return null;
  let changed = false;
  const next = { ...records };
  for (const x of items as CommanderRequest[]) {
    if (!x || typeof x.id !== "string" || typeof x.ref !== "string") continue;
    const held = next[x.id];
    if (!held || String(x.updatedAt ?? "") > String(held.updatedAt ?? "")) {
      next[x.id] = { ...held, ...x };
      changed = true;
    }
  }
  return changed ? next : null;
}

/** What is stored for other devices: the newest 60 requests, none still being sent. */
export function toStore(records: Readonly<Record<string, CommanderRequest>>) {
  return {
    items: Object.values(records)
      .filter((r) => r.state !== "sending")
      .sort((a, b) =>
        String(b.requestedAt).localeCompare(String(a.requestedAt)),
      )
      .slice(0, 60),
    updatedAt: new Date().toISOString(),
  };
}

/** The line a person pastes into an agent's chat and keeps typing after. */
export const referenceText = (title: string, key?: string): string =>
  `Regarding task "${title}"${key ? `, ${key}` : ""}: `;
