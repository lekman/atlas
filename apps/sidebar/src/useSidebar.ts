// biome-ignore-all lint/plugin/@lekman/biome-config/function-length-warning: baseline in architecture.json
import type { Host, Runtime } from "@atlas/runtime";
import { nextEvent, visibleViews, type WorkItem } from "@atlas/ui/sidebar";
import { useMemo } from "react";

import { clientColour, type SidebarConfig } from "./config";
import { hostsFor } from "./hosts";
import { HERE } from "./moves";
import { useFlash } from "./useFlash";
import { useNow } from "./useNow";
import { useOverlays } from "./useOverlays";
import { usePreferences } from "./usePreferences";
import { useSidebarData } from "./useSidebarData";
import { useViewChoices } from "./useViewChoices";
import { useWorklistChoices } from "./useWorklistChoices";
import { useWorkNote } from "./useWorkNote";
import { sidebarViews } from "./views";

/** A client's name and colour, for a client the configuration does not know as well. */
const OTHER = { name: "Other", colour: "var(--client-other)" };

/**
 * Everything the sidebar's views show and do, in one object: the data and
 * actions of `useSidebarData`, the kept choices, the open overlays, and
 * what follows from them for the client in focus.
 */
export function useSidebar(
  runtime: Runtime,
  config: SidebarConfig,
  fixedNow: Date | undefined,
  host: Host | null,
) {
  const now = useNow(fixedNow);
  const views = useMemo(() => sidebarViews(config), [config]);
  const clients = useMemo(
    () =>
      config.clients.map((c) => ({
        key: c.key,
        name: c.name,
        colour: clientColour(c.key, config),
      })),
    [config],
  );
  const clientKeys = config.clients.map((c) => c.key);
  const choices = useViewChoices(views, clients);
  const worklistChoices = useWorklistChoices(clientKeys);
  const data = useSidebarData(runtime, config, now);
  const overlays = useOverlays(host, data.workItems);
  const prefs = usePreferences();
  const note = useWorkNote();
  const flash = useFlash();
  const { focus } = choices;
  const inFocus = (key: string) => focus === "all" || key === focus;
  const shownEvents =
    data.calendar.events?.filter((e) => inFocus(e.client)) ?? null;
  const tomorrow = new Date(now);
  tomorrow.setHours(24, 0, 0, 0);
  return {
    ...data,
    ...choices,
    ...worklistChoices,
    ...overlays,
    ...note,
    runtime,
    config,
    now,
    tomorrow,
    clients,
    clientKeys,
    prefs,
    inFocus,
    clientOf: (key: string) => clients.find((c) => c.key === key) ?? OTHER,
    shown: visibleViews(views, focus, choices.view),
    shownHosts: data.hosts.data
      ? hostsFor(data.hosts.data.hosts, focus, config)
      : null,
    shownEvents,
    next: shownEvents ? nextEvent(shownEvents, now) : null,
    syncState: {
      liveAt: data.worklist.liveAt,
      syncedAt: data.worklist.doc?.syncedAt ?? null,
      error: data.sync && "error" in data.sync ? data.sync.error : null,
    },
    triageFor: (rows: readonly WorkItem[]) => {
      const ready = rows.filter(
        (t) => data.sizing?.[String(t.ref).slice(3)],
      ).length;
      return {
        label: `Triage ${rows.length}${ready ? ` (${ready} suggested)` : ""}`,
        hint: ready
          ? "Check the suggested value and effort, then save"
          : "No suggestions yet; grade them by hand",
        onSelect: () => overlays.setTriage(rows),
      };
    },
    // A tracker row's task: its band and client open, and its row flashes.
    showInWorklist: (task: WorkItem) => {
      worklistChoices.showBand(HERE[task.band ?? ""] ?? "today");
      const next = new Set(worklistChoices.workFolded);
      next.delete(task.customer);
      worklistChoices.fold(next);
      if (!inFocus(task.customer)) choices.choose("all");
      choices.open("worklist");
      flash(task.ref ?? null);
    },
  };
}

/** The sidebar's state and actions, as `useSidebar` gives them to its views. */
export type SidebarState = ReturnType<typeof useSidebar>;
