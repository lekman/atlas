// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import { MissionsList, taskKey } from "@atlas/ui/console";

import { AskDone } from "./ask-done";

import type { ConsoleState } from "./useConsole";

/** What Missions draws from. */
export interface MissionsSectionProps {
  /** The console's state, from `useConsole`. */
  state: ConsoleState;
}

/**
 * Missions: the worklist by saved filter or range, with a failed action or
 * copy above it. Today's order comes from the day report and Waiting on me
 * from the asks that are tasks, with Done on each, as Radar has them.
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
      {state.actions.error ? (
        <p className="console-request" role="alert">
          {state.actions.error}
        </p>
      ) : null}
      {askDone.error ? (
        <p className="console-request" role="alert">
          {askDone.error}
        </p>
      ) : null}
      {menu.note ? (
        <p className="console-request" role="status">
          {menu.note}
        </p>
      ) : null}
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
        />
      )}
    </>
  );
}
