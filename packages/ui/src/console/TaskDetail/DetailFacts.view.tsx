import type { ReactNode } from "react";

import { TRACKER_NAME, ticketLabel } from "../../sidebar/details/model";
import { quadrantOf } from "../../sidebar/worklist/model";
import { GradePicks, StatusPick } from "./FactPicks.view";
import { ticketTone } from "./task-detail";
import { QUADRANT_WORDS, type TaskDetailProps, type TicketFact } from "./types";

/** What the task's facts draw from. */
export type DetailFactsProps = Pick<
  TaskDetailProps,
  | "task"
  | "systemName"
  | "onDone"
  | "onState"
  | "onAssess"
  | "onOpenAgent"
  | "agentName"
> & {
  /** The status in words, for a task whose state cannot be set here. */
  statusWord: string;
  /** The tracker ticket, when the task has one. */
  ticket: TicketFact | null;
};

/** The ticket's key, linked to its tracker when it can be, and its live status. */
function Ticket({ ticket }: { ticket: TicketFact }) {
  return (
    <span className="console-ticket" title={TRACKER_NAME[ticket.system]}>
      {ticket.url ? (
        <a href={ticket.url} target="_blank" rel="noreferrer noopener">
          {ticketLabel(ticket.key)}
        </a>
      ) : (
        <span>{ticketLabel(ticket.key)}</span>
      )}
      {ticket.status ? (
        <span className="console-badge" data-tone={ticketTone(ticket.status)}>
          {ticket.status}
        </span>
      ) : null}
    </span>
  );
}

/**
 * The task's facts, one term and value per row: Status and Grade, which a
 * database task sets in place, then Quadrant, System, Due, Planned, the
 * tracker ticket and the agent that claimed it.
 */
export function DetailFacts(props: DetailFactsProps) {
  const { task, systemName, ticket, onOpenAgent, agentName } = props;
  const agent = agentName ?? task.claimedBy;
  const facts: Array<[string, ReactNode]> = [
    ["Status", <StatusPick {...props} />],
    ["Grade", <GradePicks {...props} />],
    [
      "Quadrant",
      <span title="Follows from the value and the due date">
        {QUADRANT_WORDS[quadrantOf(task)] ?? "Ungraded"}
      </span>,
    ],
    ["System", systemName],
  ];
  if (task.due) facts.push(["Due", task.due]);
  if (task.day) facts.push(["Planned", task.day]);
  if (ticket) facts.push(["Ticket", <Ticket ticket={ticket} />]);
  if (task.claimedBy)
    facts.push([
      "Agent",
      onOpenAgent ? (
        <button
          type="button"
          className="console-link"
          title="Open the agent in Agents"
          onClick={onOpenAgent}
        >
          {agent}
        </button>
      ) : (
        agent
      ),
    ]);
  return (
    <dl className="console-facts">
      {facts.map(([term, value]) => (
        <div key={term}>
          <dt>{term}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
