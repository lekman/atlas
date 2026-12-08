import {
  Agenda,
  agendaDays,
  HostsPanel,
  Note,
  ReleaseStatus,
  type SidebarView,
} from "@atlas/ui/sidebar";

import { TrackerTab } from "./TrackerTab";
import type { SidebarState } from "./useSidebar";
import { WorklistTab } from "./WorklistTab";

/** The calendar's notes: the sample feed's note, then each calendar's errors. */
function AgendaNotes({ s }: { s: SidebarState }) {
  const samples = s.config.calendar?.samples;
  return (
    <>
      {samples && s.calendar.usingSamples && s.inFocus(samples.client) && (
        <Note tone="warn">
          <span className="tag sample">sample</span> {samples.note}
        </Note>
      )}
      {s.calendar.errors.map((e) => (
        <Note key={e.text} tone={e.tone}>
          {e.text}
        </Note>
      ))}
    </>
  );
}

/** One view's panel: hosts, the worklist, the calendar, release status or a tracker. */
export function SidebarPanel({
  s,
  view,
}: {
  s: SidebarState;
  view: SidebarView & { label: string };
}) {
  const { now, focus, clientOf, release } = s;
  const releaseView = (
    <ReleaseStatus
      doc={release.data}
      live={release.live}
      error={release.failure}
      now={now}
    />
  );
  if (view.id === "hosts")
    return (
      <HostsPanel
        doc={s.hosts.data}
        hosts={s.shownHosts ?? []}
        live={s.hosts.live}
        error={s.hosts.error}
        allClients={focus === "all"}
        clientOf={(h) => clientOf(h.customer ?? h.clientId)}
        now={now}
      />
    );
  if (view.id === "worklist") return <WorklistTab s={s} />;
  if (view.id === "agenda")
    return (
      <Agenda
        days={s.shownEvents ? agendaDays(s.shownEvents, now) : null}
        scope={
          focus === "all" ? "All customers" : `${clientOf(focus).name} only`
        }
        notes={<AgendaNotes s={s} />}
        clientOf={clientOf}
        now={now}
      />
    );
  if (view.id === "release") return releaseView;
  return <TrackerTab s={s} view={view} release={releaseView} />;
}
