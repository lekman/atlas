import {
  AskView,
  quadrantOf,
  SettingsView,
  syncLabel,
  TriageView,
} from "@atlas/ui/sidebar";

import { CommanderAnswer } from "./CommanderAnswer";
import { dayKey } from "./day";
import { Failure } from "./failure";
import { TaskDetails } from "./TaskDetails";
import type { SidebarState } from "./useSidebar";
import { waitingRows } from "./waiting";

/** An ask with no task, open over the sidebar so the operator can answer it. */
function AskOverlay({ s }: { s: SidebarState }) {
  const { asking, config } = s;
  if (!asking) return null;
  return (
    <AskView
      item={asking}
      clientName={
        waitingRows([asking], "all", config, s.clientOf)[0]?.client.name ??
        "Other"
      }
      onClose={() => s.setAsking(null)}
    >
      <CommanderAnswer
        item={asking}
        commander={s.commander}
        operator={config.operator ?? "you"}
        onAnswered={() =>
          s.setAsking((open) => (open === asking ? null : open))
        }
        onCopy={s.copyLine}
      />
    </AskView>
  );
}

/** Triage over the sidebar: the ungraded tasks it was opened with that are still ungraded. */
function TriageOverlay({ s }: { s: SidebarState }) {
  const { triage, planning } = s;
  if (!triage) return null;
  return (
    <TriageView
      items={(s.workItems ?? []).filter(
        (t) =>
          !t.done &&
          quadrantOf(t) === "unsized" &&
          String(t.ref).startsWith("db:") &&
          triage.some((x) => x.ref === t.ref),
      )}
      sizing={s.sizing ?? {}}
      clientOf={s.clientOf}
      clientOrder={s.clientKeys}
      today={dayKey(s.now)}
      onSave={(grades) => {
        // Grading says what failed in Triage's note; this logs what escapes it.
        planning
          .grade(grades)
          .catch((error: unknown) =>
            console.warn(
              "triage: the grades were not saved",
              Failure.code(error),
            ),
          );
      }}
      busy={planning.busy}
      note={planning.triageNote}
      onClose={() => s.setTriage(null)}
    />
  );
}

/**
 * What opens over the sidebar: an ask's answer view, a task's details, the
 * settings and Triage.
 */
export function SidebarOverlays({ s }: { s: SidebarState }) {
  const { openItem, prefs, now } = s;
  return (
    <>
      <AskOverlay s={s} />
      {openItem && (
        <TaskDetails
          key={openItem.ref ?? openItem.title}
          runtime={s.runtime}
          config={s.config}
          item={openItem}
          clientName={s.clientOf(openItem.customer).name}
          now={now}
          commander={s.commander}
          actions={s.actions}
          planning={s.planning}
          waiting={s.waiting.data?.items ?? []}
          detailsIndex={s.detailsIndex?.items ?? {}}
          onClose={s.closeDetails}
          onDone={s.closeDetails}
          onCopy={s.copyLine}
        />
      )}
      {s.settingsOpen && (
        <SettingsView
          world={prefs.world}
          onWorld={prefs.setWorld}
          lighting={prefs.lighting}
          onLighting={prefs.setLighting}
          deviceIsDark={prefs.deviceIsDark}
          sound={prefs.sound}
          onSound={prefs.setSound}
          onPreview={prefs.preview}
          sync={syncLabel(s.syncState, now)}
          onClose={() => s.setSettingsOpen(false)}
        />
      )}
      <TriageOverlay s={s} />
    </>
  );
}
