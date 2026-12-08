import { RequestLine, Worklist } from "@atlas/ui/sidebar";

import { dayKey } from "./day";
import { QuadrantMenu } from "./QuadrantMenu";
import { RowMenu } from "./RowMenu";
import type { SidebarState } from "./useSidebar";
import { WorklistMenu } from "./WorklistMenu";
import { WorklistNotes } from "./WorklistNotes";

/**
 * The worklist tab: the operator's tasks by band, client and quadrant, the
 * asks and notes above them, and a menu on each task, each quadrant and
 * the list.
 */
export function WorklistTab({ s }: { s: SidebarState }) {
  const { workItems, now } = s;
  return (
    <Worklist
      items={workItems}
      loading={workItems === null && s.worklist.pending}
      empty={
        s.runtime.present
          ? "No worklist yet. Open this page in the Claude desktop app on your Mac, or wait for the scheduled sync."
          : "The worklist needs the page's data store or the local server, and neither is available in this view."
      }
      band={s.band}
      onBand={s.chooseBand}
      clients={s.clients}
      focus={s.focus}
      folded={s.workFolded}
      onFold={s.toggleFold}
      showDone={s.showDone}
      showWaiting={s.showWaiting}
      today={dayKey(now)}
      tomorrow={dayKey(s.tomorrow)}
      onOpen={s.openDetails}
      quadrantActions={(q, rows) => <QuadrantMenu s={s} q={q} rows={rows} />}
      rowActions={(t) => (t.done || !t.ref ? null : <RowMenu s={s} t={t} />)}
      // One status per task: a claim is newer than the Commander request that led to it.
      rowStatus={(t) =>
        t.claimedBy ? null : (
          <RequestLine request={s.commander.latest(t.ref)} now={now} />
        )
      }
      busyRef={s.actions.busyRef}
      notes={<WorklistNotes s={s} />}
      menu={workItems && <WorklistMenu s={s} items={workItems} />}
    />
  );
}
