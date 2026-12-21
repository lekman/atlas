// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import {
  LiveHauls,
  MissionsDayStrip,
  MissionsList,
  taskKey,
} from "@atlas/ui/console";

import { AskDone } from "./ask-done";
import { RadarInputs } from "./radar-inputs";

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
 * The day under the Missions heading, narrowed to the scope: progress on
 * the brief, the stand-up and the haul, counted from the task log until
 * the wrap runs.
 */
function DayStrip({ state }: MissionsSectionProps) {
  const { scope, radar } = state;
  const inScope = (client: string) => !scope.scope || client === scope.scope;
  const logged = state.log.items?.filter((t) => inScope(t.customer));
  return (
    <MissionsDayStrip
      day={RadarInputs.scopeDay(radar.day, (id) =>
        inScope(radar.dayClient(id)),
      )}
      states={radar.states}
      statesAt={state.worklist.liveAt ? new Date(state.worklist.liveAt) : null}
      // A failed or late read of the log is not a day with nothing done.
      live={
        logged && !state.log.note ? LiveHauls.of(logged, state.today) : null
      }
      scoped={Boolean(scope.scope)}
      dayNote={radar.dayNote}
      // The wrap names clients by database id and the log by page key; dayClient leaves a key as it is.
      clientName={(id) => state.systemName(radar.dayClient(id))}
    />
  );
}

/**
 * Missions: the worklist by saved filter or range, with a failed action or
 * copy above it. Today's order comes from the day report and Waiting on me
 * from the asks that are tasks, with Done on each, as Radar has them.
 * The day's strip sits under the heading: progress on the brief, the
 * stand-up and the haul, counted from the task log until the wrap runs.
 * Opening a task closes the triage pane and the copy note; the Triage
 * button opens Commander's suggestions or asks for them.
 */
export function MissionsSection({ state }: MissionsSectionProps) {
  const { missions, menu, triage, scope, radar, beam, askDone } = state;
  const waiting = (beam.rows ?? []).flatMap((r) => {
    const task = AskDone.task(r.item);
    return task ? [task] : [];
  });
  return (
    <>
      <Notes
        alerts={[state.actions.error, askDone.error]}
        notes={[radar.dayError, menu.note]}
      />
      {state.worklist.pending ? (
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
          strip={<DayStrip state={state} />}
        />
      )}
    </>
  );
}
