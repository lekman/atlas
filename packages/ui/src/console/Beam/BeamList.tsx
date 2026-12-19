// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { SectionHeading } from "../SectionHeading";
import { BeamGroup } from "./BeamGroup";
import { BeamSearch } from "./BeamSearch";
import { BeamAsks } from "./beam-asks";
import type { BeamListProps } from "./types";

/**
 * Beam: the approvals and questions that wait on the operator, from
 * Commander, its workers and the tasks, grouped by system with the oldest
 * first. Asks already answered or dismissed are hidden until the filter
 * shows them; the search matches the question, the asker and the task.
 * Opening one shows the answer form beside the list, or over it on a phone.
 */
export function BeamList({
  rows,
  notes = [],
  operator,
  systemName,
  clientOrder,
  scope,
  onScope,
  selectedKey,
  onSelect,
  answered = () => null,
  onDone,
  canDone,
  completing = null,
  query = "",
  onQuery,
  showAnswered = false,
  onShowAnswered,
  now,
}: BeamListProps) {
  const { inScope, shown, hidden, ...counts } = BeamAsks.visible(rows, {
    scope,
    query,
    operator,
    showAnswered,
    systemName,
    answered,
  });
  return (
    <div className="console-beam">
      <SectionHeading
        title="Beam"
        scope={scope ? systemName(scope) : null}
        {...(onScope ? { onScope } : {})}
      />
      {notes.map((n) => (
        <p key={n} className="console-request" role="status">
          {n}
        </p>
      ))}
      <BeamSearch
        query={query}
        answered={counts.answered}
        showAnswered={showAnswered}
        {...(onQuery ? { onQuery } : {})}
        {...(onShowAnswered ? { onShowAnswered } : {})}
      />
      {hidden > 0 && rows !== null ? (
        <p className="console-hidden-note">
          {hidden} hidden by the search or the filter
        </p>
      ) : null}
      {rows === null ? (
        <p className="console-empty">Reading what waits on you…</p>
      ) : shown.length === 0 ? (
        <p className="console-empty">
          {inScope.length ? "No ask matches." : "Nothing waits on you."}
        </p>
      ) : (
        BeamAsks.groups(shown, clientOrder).map(([client, list]) => (
          <BeamGroup
            key={client}
            name={BeamAsks.groupName(client || null, systemName)}
            rows={list}
            operator={operator}
            selectedKey={selectedKey}
            onSelect={onSelect}
            answered={answered}
            {...(onDone ? { onDone } : {})}
            {...(canDone ? { canDone } : {})}
            completing={completing}
            now={now}
          />
        ))
      )}
    </div>
  );
}
