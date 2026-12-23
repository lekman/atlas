// biome-ignore-all lint/plugin/@lekman/biome-config/function-length: baseline in architecture.json
import type { Runtime } from "@atlas/runtime";
import type { Section } from "@atlas/ui/console";
import { RailHidden } from "@atlas/ui/console/rail-hidden";
import { SectionMemory } from "@atlas/ui/console/section-memory";
import { useEffect, useMemo, useState } from "react";

import type { SidebarConfig } from "../config";
import { AgentLinks } from "./agent-links";
import { ConsoleNavigation } from "./console-navigation";
import { DetailChoice } from "./detail-choice";
import { ShortcutChoices } from "./shortcut-choices";
import { useAgentSelection } from "./useAgentSelection";
import { useAgents } from "./useAgents";
import { useAtlasEvents } from "./useAtlasEvents";
import { useBeam } from "./useBeam";
import { useConsoleCore } from "./useConsoleCore";
import { useConsoleTriage } from "./useConsoleTriage";
import { useFrameSettings } from "./useFrameSettings";
import { useHerdrChanges } from "./useHerdrChanges";
import { useLogFeed } from "./useLogFeed";
import { useMapFeed } from "./useMapFeed";
import { useMissions } from "./useMissions";
import { useRadar } from "./useRadar";
import { useScope } from "./useScope";
import { useShields } from "./useShields";
import { useTaskMenu } from "./useTaskMenu";

/**
 * Everything the console shows and does, on real data: what every section
 * shares, each section's reads and state, the detail open, and the moves
 * between sections. `fixedNow` fixes the time, and `opening` the section,
 * for tests and stories; otherwise the console opens on the section the
 * reader left open, and remembers the one they open.
 */
export function useConsole(
  runtime: Runtime,
  config: SidebarConfig,
  fixedNow?: Date,
  opening?: Section,
) {
  const core = useConsoleCore(runtime, config, fixedNow);
  const { worklist, commander, items, relay, now } = core;
  const triage = useConsoleTriage(runtime, worklist, commander, now);
  const shields = useShields(runtime, worklist, relay, now);
  const log = useLogFeed(runtime);
  const frame = useFrameSettings();
  const [section, setSection] = useState<Section>(
    () => opening ?? RailHidden.opening(SectionMemory.read(), frame.railShown),
  );
  const missions = useMissions(
    runtime,
    items,
    commander,
    section === "missions",
  );
  // Missions reads the day report and the finance pack while it is open, so its Finance pane shows when a pack exists.
  const radar = useRadar(runtime, config, items, now, section === "missions");
  useEffect(() => SectionMemory.write(section), [section]);
  // With no pack, the Finance pane goes back to the tasks, so the pack's return never moves the reader.
  useEffect(() => {
    if (!radar.finance)
      missions.setPane((pane) => (pane === "finance" ? "tasks" : pane));
  }, [radar.finance, missions.setPane]);
  // Hiding the open section in Settings moves the console to the first section the menu still shows.
  useEffect(
    () => setSection((open) => RailHidden.opening(open, frame.railShown)),
    [frame.railHidden],
  );
  const herdr = useHerdrChanges(runtime);
  const agents = useAgents(
    runtime,
    section === "agents",
    herdr.tick,
    config.clients,
  );
  const map = useMapFeed(runtime, section === "map", agents.terminals);
  const mapEvents = useAtlasEvents(runtime, section === "map", map.sequence);
  const beam = useBeam(core, agents.all, herdr.bump, agents.herdrLive);
  const agent = useAgentSelection(
    runtime,
    agents.all,
    section === "agents" && !frame.settingsOpen,
  );
  const scope = useScope();
  const shortcuts = useMemo(() => ShortcutChoices.of(config), [config]);
  const menu = useTaskMenu(commander, core.actions, relay, missions.range);
  const go = ConsoleNavigation.of({
    section,
    setSection,
    setRange: missions.setRange,
    showAllOpen: () => missions.setSaved("open"),
    showTasks: () => missions.setPane("tasks"),
    setTask: missions.setSelected,
    setAgent: agent.setSelected,
    openAgent: agent.open,
    setAsk: beam.setSelected,
    openAsk: beam.openKey,
    closeShield: () => shields.setSelected(null),
    closeSettings: frame.closeSettings,
    closeTriage: () => triage.setOpen(false),
    taskFor: (ref) => AgentLinks.task(items, ref),
  });
  const detail = DetailChoice.of({
    section,
    triage: triage.showing,
    shield: shields.selected !== null,
    agent: agent.row !== null,
    ask: beam.row !== null,
    task: missions.task !== null,
  });
  return {
    ...core,
    /** Whether this page reaches the dashboard host, which some requests to Commander need. */
    hosted: runtime.present,
    section,
    triage,
    shields,
    radar,
    log,
    frame,
    map: { ...map, events: mapEvents },
    agents,
    beam,
    agent,
    scope,
    missions,
    menu,
    go,
    detail,
    /** The Shortcuts panel's buttons, from the config's `shortcuts` or the default list. */
    shortcuts,
  };
}

/** Everything the console's views draw from. */
export type ConsoleState = ReturnType<typeof useConsole>;
