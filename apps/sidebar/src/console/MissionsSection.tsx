// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { MissionsAside, MissionsList, taskKey } from "@atlas/ui/console";

import { AskDone } from "./ask-done";
import { MissionsDayStripSection } from "./MissionsDayStripSection";
import { MissionsPaneSection } from "./MissionsPaneSection";

import type { ConsoleState } from "./useConsole";

/** What Missions draws from. */
export interface MissionsSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/** A failed action or Done as an alert, and a failed day read or a copy note as a status, one line each. */
function Notes({
  alerts,
  notes,
}: {
  alerts: readonly (string | null)[];
  notes: readonly (string | null)[];
}) {
  const line = (role: "alert" | "status") => (text: string | null) =>
    text ? (
      <p key={`${role}:${text}`} className="console-request" role={role}>
        {text}
      </p>
    ) : null;
  return (
    <>
      {alerts.map(line("alert"))}
      {notes.map(line("status"))}
    </>
  );
}

/**
 * Missions: the worklist by saved filter or range, with a failed action or
 * copy above it. Today's order comes from the day report and Waiting on me
 * from the asks that are tasks, with Done on each, as Radar has them.
 * The day's strip sits under the heading: progress on the brief, the
 * stand-up and the haul, counted from the task log until the wrap runs.
 * Opening a task closes the triage pane and the copy note; the Triage
 * button opens Commander's suggestions or asks for them. The meetings,
 * the tickets and the finance pack show in place of the list on their panes.
 */
export function MissionsSection({ state }: MissionsSectionProps) {
  const { missions, menu, triage, scope, radar, beam, askDone } = state;
  // The Finance pane goes back to the tasks when the pack is gone.
  const pane =
    missions.pane === "finance" && !radar.finance ? "tasks" : missions.pane;
  const waiting = (beam.rows ?? []).flatMap((r) => {
    const task = AskDone.task(r.item);
    return task ? [task] : [];
  });
  return (
    <>
      <Notes
        alerts={[state.actions.error, askDone.error, triage.error]}
        notes={[menu.note]}
      />
      {pane !== "tasks" ? (
        <MissionsAside
          scopeName={scope.scope ? state.systemName(scope.scope) : null}
          onScope={() => scope.setPicking(true)}
          top={<MissionsDayStripSection state={state} />}
        >
          <MissionsPaneSection state={state} pane={pane} />
        </MissionsAside>
      ) : state.worklist.pending ? (
        <p className="console-empty">Reading the worklist…</p>
      ) : (
        <MissionsList
          items={state.items}
          today={state.today}
          tomorrow={state.tomorrow}
          range={missions.range}
          view={missions.view}
          scope={scope.scope}
          query={missions.query}
          filter={missions.filter}
          folded={missions.folded}
          selectedKey={missions.selected}
          systemName={state.systemName}
          mondayPrefix={state.mondayPrefix}
          actionsFor={menu.actionsFor}
          actionsFooterFor={menu.footerFor}
          onRangeChange={(next) => {
            missions.setRange(next);
            missions.setSelected(null);
          }}
          onViewChange={missions.setView}
          onScope={() => scope.setPicking(true)}
          triage={triage.state}
          onTriage={() => {
            if (triage.press()) missions.setSelected(null);
          }}
          onTriageCancel={triage.cancel}
          onSelect={(t) => {
            triage.setOpen(false);
            missions.setSelected(taskKey(t));
            menu.setNote(null);
          }}
          onQuery={missions.setQuery}
          onFilter={missions.setFilter}
          onFold={missions.setFolded}
          saved={missions.saved}
          onSaved={(next) => {
            missions.setSaved(next);
            missions.setSelected(null);
          }}
          brief={radar.day?.brief ?? null}
          states={radar.states}
          waiting={waiting}
          onDoneAsk={(task) => {
            const ask = (beam.rows ?? []).find(
              (r) => r.item.kind === "task" && r.item.ref === task.ref,
            );
            if (ask) void askDone.done(ask.item);
          }}
          completing={askDone.pending}
          strip={<MissionsDayStripSection state={state} />}
        />
      )}
    </>
  );
}
