import {
  ClientPill,
  formatDay,
  formatDuration,
  formatTime,
  HeaderButtons,
  NextUp,
  SidebarHeader,
} from "@atlas/ui/sidebar";

import type { SidebarState } from "./useSidebar";

/**
 * The top of the sidebar: the time, the sync state and the header buttons,
 * then the next event for the client in focus with the client pill.
 */
export function SidebarTop({ s }: { s: SidebarState }) {
  const { next, now, prefs } = s;
  return (
    <>
      <SidebarHeader
        now={now}
        sync={s.syncState}
        controls={
          <HeaderButtons
            soundOn={prefs.sound.enabled}
            onSound={() =>
              prefs.setSound({ ...prefs.sound, enabled: !prefs.sound.enabled })
            }
            onSettings={() => s.setSettingsOpen(true)}
          />
        }
      />
      <NextUp
        state={next?.state ?? "next"}
        title={
          next
            ? `${next.event.title}${next.event.sample ? " (sample)" : ""}`
            : undefined
        }
        empty={s.shownEvents ? "Nothing in the next 7 days" : "—"}
        countdown={
          next
            ? next.state === "now"
              ? `ends in ${formatDuration(next.event.end.getTime() - now.getTime())}`
              : `in ${formatDuration(next.event.start.getTime() - now.getTime())}`
            : undefined
        }
        when={
          next
            ? `${next.event.start >= s.tomorrow ? `${formatDay(next.event.start)} ` : ""}${formatTime(next.event.start)}–${formatTime(next.event.end)} · ${s.clientOf(next.event.client).name}`
            : undefined
        }
        corner={
          <ClientPill clients={s.clients} focus={s.focus} onChoose={s.choose} />
        }
      />
    </>
  );
}
