import type { Host, Runtime } from "@atlas/runtime";
import { Note, SidebarFrame, TabPanel } from "@atlas/ui/sidebar";

import { config as defaultConfig, type SidebarConfig } from "./config";
import { DetailsTab } from "./DetailsTab";
import { SidebarOverlays } from "./SidebarOverlays";
import { SidebarPanel } from "./SidebarPanel";
import { SidebarTabs } from "./SidebarTabs";
import { SidebarTop } from "./SidebarTop";
import { useSidebar } from "./useSidebar";

/** What the page is given: the runtime, the configuration, a fixed time for stories and tests, and the host. */
export interface AppProps {
  runtime: Runtime;
  config?: SidebarConfig;
  now?: Date;
  /**
   * The editor's own features, found before the first render. In VS Code
   * the sidebar opens details in an editor tab through it, and a tab with a
   * mode shows one task's details alone. Null everywhere else.
   */
  host?: Host | null;
}

/**
 * The page: one task's details when the host made it a details tab, and
 * the sidebar otherwise.
 */
export function App({
  host = null,
  config = defaultConfig,
  ...props
}: AppProps) {
  return host?.mode?.view === "details" ? (
    <DetailsTab
      runtime={props.runtime}
      config={config}
      taskRef={host.mode.ref}
      now={props.now}
    />
  ) : (
    <Sidebar {...props} config={config} host={host} />
  );
}

/**
 * The sidebar: the header and next event, the view tabs and their panels,
 * and what opens over them. `useSidebar` holds its state and actions.
 */
function Sidebar({
  runtime,
  config,
  now,
  host,
}: AppProps & { config: SidebarConfig; host: Host | null }) {
  const s = useSidebar(runtime, config, now, host);
  return (
    <SidebarFrame
      fill
      world={{ id: s.prefs.world, lighting: s.prefs.resolved }}
    >
      <SidebarTop s={s} />
      {!runtime.present && (
        <Note tone="warn">Live connectors aren't available in this view.</Note>
      )}
      <SidebarTabs s={s} />
      {s.shown.views.map((v) => (
        <TabPanel
          key={v.id}
          idPrefix="sidebar"
          id={v.id}
          selected={s.shown.selected}
        >
          <SidebarPanel s={s} view={v} />
        </TabPanel>
      ))}
      <SidebarOverlays s={s} />
    </SidebarFrame>
  );
}
