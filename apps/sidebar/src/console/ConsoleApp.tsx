import type { Runtime } from "@atlas/runtime";
import {
  ConsoleFrame,
  type Section,
  shieldAlerts,
  shieldRows,
} from "@atlas/ui/console";

import type { SidebarConfig } from "../config";
import { ConsoleDetail } from "./ConsoleDetail";
import { ConsoleList } from "./ConsoleList";
import { ScopePanel } from "./ScopePanel";
import { SettingsPanel } from "./SettingsPanel";
import { useConsole } from "./useConsole";

/** What the console page needs: where its data comes from, and its configuration. */
export interface ConsoleAppProps {
  /** The page's runtime, which answers the dashboard host's tools and the store. */
  runtime: Runtime;
  /** The clients, trackers, calendars and inbox this page knows. */
  config: SidebarConfig;
  /** A fixed time, for tests. */
  now?: Date;
  /** The section to open on, for stories; otherwise the one the reader left open. */
  section?: Section;
}

/**
 * The full-page console on real data: the worklist the sidebar reads, its
 * task actions, the Commander inbox, the details pages and pull requests,
 * and host statistics. Missions and Shields are built; the other sections
 * say what they will hold. Each section's state comes from `useConsole`,
 * and each section draws itself; this joins them in the frame.
 */
export function ConsoleApp({ runtime, config, now, section }: ConsoleAppProps) {
  const state = useConsole(runtime, config, now, section);
  const { frame, prefs, go } = state;
  return (
    <ConsoleFrame
      railSide={frame.railSide}
      railOrder={frame.railShown}
      focusRing={frame.focusRing}
      wide={state.section === "map" || state.section === "radar"}
      fleets={[]}
      fleetId=""
      score={null}
      relay={state.relay}
      {...(config.liveView ? { liveView: config.liveView } : {})}
      section={state.section}
      counts={{
        shields: shieldAlerts(shieldRows(state.shields.data)),
        beam: state.beam.unanswered,
      }}
      settingsOpen={frame.settingsOpen}
      settings={<SettingsPanel state={state} />}
      list={<ConsoleList state={state} />}
      detail={state.detail ? <ConsoleDetail state={state} /> : null}
      overlay={state.scope.picking ? <ScopePanel state={state} /> : null}
      onFleetChange={() => undefined}
      onSelectSection={go.selectSection}
      onBack={go.back}
      onSettings={frame.toggleSettings}
      soundOn={prefs.sound.enabled}
      onSound={() =>
        prefs.setSound({ ...prefs.sound, enabled: !prefs.sound.enabled })
      }
    />
  );
}
