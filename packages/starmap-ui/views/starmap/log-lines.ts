import type { AtlasEvent, Dataset } from "@atlas/core";

/** One line of the tight beam log. */
export interface LogLine {
  key: string;
  /** When the server took the event, as "09:42" on this device's clock; empty when unknown. */
  time: string;
  /** Who sent it or what happened to whom, as "Ledger → Depot". */
  who: string;
  /** What was said or what happened. */
  text: string;
  /** A message between agents, an outside system, or a ship's own change. */
  kind: "beam" | "outside" | "ship";
}

/** The most lines the log shows, newest at the bottom. */
export const LOG_LINES = 10;

/**
 * The tight beam log's lines: messages between agents, events from outside
 * systems, and ships launched, returned or changing status, each with its
 * time, newest at the bottom, ten at most. Agents are named as the map
 * names them; an id the map does not know is shown as it is.
 */
export class LogLines {
  /** The last ten events in words. */
  static of(
    events: readonly {
      sequence: number;
      receivedAt: string;
      event: AtlasEvent;
    }[],
    dataset: Dataset,
  ): LogLine[] {
    const names = new Map(dataset.agents.map((a) => [a.id, a.name]));
    const name = (id: string) => names.get(id) ?? id;
    return events
      .slice(-LOG_LINES)
      .flatMap(({ sequence, receivedAt, event }) => {
        const line = LogLines.words(event, name);
        return line
          ? [
              {
                key: String(sequence),
                time: LogLines.time(receivedAt),
                ...line,
              },
            ]
          : [];
      });
  }

  /** An event's who, text and kind, or null for one the log does not show. */
  static words(
    event: AtlasEvent,
    name: (id: string) => string,
  ): Omit<LogLine, "key" | "time"> | null {
    switch (event.type) {
      case "agent-message":
        return {
          who: `${name(event.from)} → ${name(event.to)}`,
          text: event.text,
          kind: "beam",
        };
      case "external":
        return { who: event.source, text: event.text, kind: "outside" };
      case "status-change":
      case "agent-returned":
        return { who: name(event.agentId), text: event.text, kind: "ship" };
      case "agent-launched":
        return {
          who: `${name(event.parentId)} → ${event.name}`,
          text: event.text,
          kind: "ship",
        };
      default:
        return null;
    }
  }

  /** "09:42" on this device's clock, or empty when the time is not one. */
  static time(at: string): string {
    const when = new Date(at);
    if (Number.isNaN(when.getTime())) return "";
    return `${String(when.getHours()).padStart(2, "0")}:${String(when.getMinutes()).padStart(2, "0")}`;
  }
}
