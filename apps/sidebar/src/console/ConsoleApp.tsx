import type { Dataset } from "@atlas/core";
import { describeError, type Runtime, type RuntimeError } from "@atlas/runtime";
import {
  ConsoleFrame,
  ConsoleSettings,
  AgentDetail,
  AgentsList,
  readAgentFeed,
  readAgents,
  readHerdr,
  readHerdrThread,
  herdrDoneAsks,
  herdrLive,
  withHerdr,
  HERDR_SYSTEM,
  type AgentRecord,
  BeamDetail,
  BeamList,
  beamKey,
  LogList,
  readLog,
  type LogView,
  RadarList,
  radarTickets,
  type RadarTicket,
  type RadarView,
  MapView,
  MissionsList,
  rememberedFocusRing,
  rememberFocusRing,
  rememberedRailSide,
  rememberRailSide,
  TriagePanel,
  type TriageButtonState,
  type TriageRow,
  movesFor,
  scopeChoices,
  ScopeSheet,
  SectionHeading,
  sectionNames,
  sectionPurposes,
  networkFor,
  ShieldDetail,
  shieldAlerts,
  shieldRows,
  ShieldsList,
  taskKey,
  TaskDetail,
  type IntegrationInput,
  type MenuItem,
  type MissionsFilter,
  type MissionsView,
  type Range,
  type Section,
  type ShieldRow,
} from "@atlas/ui/console";
import {
  agendaDays,
  askKey,
  askReference,
  DISMISS_CHOICE,
  formatAgo,
  isWorklistDoc,
  jiraErrorText,
  OPEN_STATES,
  quadrantOf,
  jiraStatuses,
  readJira,
  referenceText,
  syncLabel,
  type WaitingItem,
  type WorkItem,
} from "@atlas/ui/sidebar";
import { useEffect, useMemo, useState } from "react";

import { askClient, type SidebarConfig } from "../config";
import { dayKey } from "../day";
import { PENDING_NOTE } from "../moves";
import { useCommander } from "../useCommander";
import { readDetailsIndex, useDetails } from "../useDetails";
import { useHosts } from "../useHosts";
import { useCalendar } from "../useCalendar";
import { useFeed } from "../useFeed";
import { useGitHub } from "../useGitHub";
import { useMonday } from "../useMonday";
import { useNow } from "../useNow";
import { usePreferences } from "../usePreferences";
import { usePullRequests } from "../usePullRequests";
import { useStored } from "../useStored";
import { useSync } from "../useSync";
import { copyText, useTaskActions } from "../useTaskActions";
import { worklistMeetings } from "../worklist";
import { useWaiting } from "../useWaiting";
import { useWorklist } from "../useWorklist";
import { relayStateOf } from "./relay";
import { useHostNetwork } from "./useHostNetwork";

export interface ConsoleAppProps {
  runtime: Runtime;
  config: SidebarConfig;
  /** A fixed time, for tests. */
  now?: Date;
}

/** A stored sync document's time, from its `syncedAt`. */
const syncedAtOf = (value: unknown): string | null => {
  const at = (value as { syncedAt?: unknown } | null)?.syncedAt;
  return typeof at === "string" ? at : null;
};

/**
 * Why a dashboard-host read shows nothing, in words, when it has no copy:
 * the host's own error, or, for the errors the feed keeps quiet, what they
 * mean here. `what` names the read: "the log", "the agent list".
 */
function feedNote(
  feed: {
    data: unknown;
    error: { text: string } | null;
    failure: { code: string } | null;
  },
  late: boolean,
  what: string,
): string | null {
  if (feed.error) return feed.error.text;
  if (feed.data) return null;
  if (feed.failure)
    return feed.failure.code === "server_not_connected" ||
      feed.failure.code === "not_granted"
      ? `${what[0]!.toUpperCase()}${what.slice(1)} comes from the dashboard server on your Mac. This device can't reach it, and no copy is stored yet; open the console on the Mac once.`
      : describeError(feed.failure as RuntimeError, "The dashboard server");
  return late
    ? `The dashboard server hasn't answered yet. If this stays, its copy on this device may need updating to read ${what}.`
    : null;
}

const SCOPE_KEY = "atlas-console-scope";
const CLOSED_KEY = "atlas-console-agent-closed";

/** The map tool's answer: a dataset and each Atlas client's system key. */
interface MapDoc {
  dataset: Dataset;
  systems?: Record<string, string>;
  fetchedAt?: string;
}

function readMap(value: unknown): MapDoc | null {
  const doc = value as Partial<MapDoc> | null;
  const d = doc?.dataset as Partial<Dataset> | undefined;
  return d &&
    Array.isArray(d.clients) &&
    Array.isArray(d.groups) &&
    Array.isArray(d.agents) &&
    Array.isArray(d.workstreams) &&
    Array.isArray(d.items)
    ? (doc as MapDoc)
    : null;
}
const TRIAGE_SAVED_KEY = "atlas-console-triage-saved";

/** The triage request whose suggestions this device saved, so its pane stays closed. */
function readTriageSaved(): string | null {
  try {
    return globalThis.localStorage?.getItem(TRIAGE_SAVED_KEY) || null;
  } catch {
    return null;
  }
}

function keepTriageSaved(id: string): void {
  try {
    globalThis.localStorage?.setItem(TRIAGE_SAVED_KEY, id);
  } catch {
    // Not kept; the pane stays closed until the page reloads.
  }
}
const HIDE_IDLE_KEY = "atlas-console-agents-hide-idle";

/** A filter choice this device keeps, such as showing closed messages. */
function readFlag(key: string): boolean {
  try {
    return globalThis.localStorage?.getItem(key) === "1";
  } catch {
    return false;
  }
}

function keepFlag(key: string, on: boolean): void {
  try {
    if (on) globalThis.localStorage?.setItem(key, "1");
    else globalThis.localStorage?.removeItem(key);
  } catch {
    // Not kept; the choice holds until the page closes.
  }
}

/** The system this device last narrowed to. Storage can be blocked. */
function readScope(): string | null {
  try {
    return globalThis.localStorage?.getItem(SCOPE_KEY) || null;
  } catch {
    return null;
  }
}

function keepScope(scope: string | null): void {
  try {
    if (scope) globalThis.localStorage?.setItem(SCOPE_KEY, scope);
    else globalThis.localStorage?.removeItem(SCOPE_KEY);
  } catch {
    // Not kept; the choice holds until the page closes.
  }
}

const rangeWord = (range: Range) =>
  `${range[0]!.toUpperCase()}${range.slice(1)}`;

/**
 * The full-page console on real data: the worklist the sidebar reads, its
 * task actions, the Commander inbox, the details pages and pull requests,
 * and host statistics. Missions and Shields are built; the other sections
 * say what they will hold.
 */
export function ConsoleApp({
  runtime,
  config,
  now: fixedNow,
}: ConsoleAppProps) {
  const now = useNow(fixedNow);
  const today = dayKey(now);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(tomorrowDate.getDate() + 1);
  const tomorrow = dayKey(tomorrowDate);

  const worklist = useWorklist(runtime, now);
  const prefs = usePreferences();
  const commander = useCommander(runtime, config.inbox);
  const actions = useTaskActions(runtime, commander, worklist.apply);
  // Triage: Commander suggests a value and an effort for each ungraded
  // database task; the pane opens when the suggestions arrive, and saving
  // them closes it until something needs a triage again.
  const ungradedTasks = (worklist.doc?.items ?? []).filter(
    (t) =>
      t.ref?.startsWith("db:") &&
      !t.done &&
      !t.meeting &&
      quadrantOf(t) === "unsized",
  );
  const triageRequest = commander.latest("triage");
  const [triageSaved, setTriageSaved] = useState(readTriageSaved);
  const [triageOpen, setTriageOpen] = useState(false);
  const [triageSaving, setTriageSaving] = useState(false);
  const [triageFailed, setTriageFailed] = useState<string | null>(null);
  const triageRows: TriageRow[] =
    triageRequest?.state === "done" && triageRequest.id !== triageSaved
      ? (triageRequest.suggestions ?? []).flatMap((s) => {
          const task = ungradedTasks.find((t) => t.ref === s.ref);
          return task
            ? [
                {
                  task,
                  value: s.value,
                  effort: s.effort,
                  ...(s.why ? { why: s.why } : {}),
                },
              ]
            : [];
        })
      : [];
  const triageState: TriageButtonState =
    triageRequest && OPEN_STATES.has(triageRequest.state)
      ? "pending"
      : triageRows.length
        ? "ready"
        : ungradedTasks.length
          ? "send"
          : "none";
  // Open the pane once, when this page sees the suggestions arrive.
  const [triageSeenPending, setTriageSeenPending] = useState<string | null>(
    null,
  );
  useEffect(() => {
    if (triageState === "pending" && triageRequest)
      setTriageSeenPending(triageRequest.id);
    if (
      triageState === "ready" &&
      triageRequest &&
      triageSeenPending === triageRequest.id
    ) {
      setTriageSeenPending(null);
      setTriageFailed(null);
      setTriageOpen(true);
    }
  }, [triageState, triageRequest, triageSeenPending]);
  const saveTriage = (
    grades: Array<{ ref: string; value: string; effort: string }>,
  ) => {
    if (!triageRequest) return;
    setTriageSaving(true);
    setTriageFailed(null);
    runtime
      .call("host:dashboard", "task_grade_many", { grades }, { cache: false })
      .then((answer) => {
        const tasks = (answer as { tasks?: unknown } | null)?.tasks;
        if (isWorklistDoc(tasks)) worklist.apply(tasks);
        keepTriageSaved(triageRequest.id);
        setTriageSaved(triageRequest.id);
        setTriageOpen(false);
      })
      .catch((err: { message?: string }) =>
        setTriageFailed(
          `Not saved: ${(err?.message || "the dashboard host refused it").replace(/[.\s]+$/, "")}. Your choices are kept.`,
        ),
      )
      .finally(() => setTriageSaving(false));
  };
  const items = worklist.doc?.items ?? [];
  const hosts = useHosts(runtime);
  const network = useHostNetwork(runtime);
  const jiraSynced = useStored(runtime, "board/jira", syncedAtOf);
  const eventsSynced = useStored(runtime, "board/events", syncedAtOf);
  const jira = useStored(runtime, "board/jira", jiraStatuses);
  useSync(runtime, {
    jira: jiraSynced ?? undefined,
    events: eventsSynced ?? undefined,
  });
  const detailsIndex = useStored(runtime, "board/details", readDetailsIndex);

  // Radar: the trackers' tickets and the week's meetings, as the sidebar reads them.
  const mondayTracker = config.trackers.find((t) => t.monday);
  const githubTracker = config.trackers.find((t) => t.github);
  const jiraTracker = config.trackers.find((t) => t.logo === "jira");
  const monday = useMonday(runtime, mondayTracker?.monday);
  const github = useGitHub(runtime, githubTracker?.github);
  const jiraDoc = useStored(runtime, "board/jira", readJira);
  const eventsDoc = useStored(runtime, "board/events", (d) =>
    typeof d === "object" && d !== null
      ? (d as { syncedAt?: string; items?: unknown })
      : null,
  );
  const workMeetings = useMemo(
    () => worklistMeetings(items, config.calendar?.timeZone ?? "Europe/London"),
    [items, config],
  );
  const calendar = useCalendar(runtime, config, eventsDoc, now, workMeetings);
  const tickets = useMemo(
    () =>
      jiraDoc === undefined && !monday.data && !github.data
        ? null
        : radarTickets({
            jira: jiraTracker
              ? { client: jiraTracker.client, doc: jiraDoc }
              : null,
            monday: mondayTracker
              ? { client: mondayTracker.client, page: monday.data }
              : null,
            github: githubTracker
              ? {
                  client: githubTracker.client,
                  page: github.data,
                  me: github.me,
                }
              : null,
            items,
          }),
    [jiraDoc, monday.data, github.data, github.me, items, config],
  );
  const radarNotes = [
    ...(jiraDoc && !jiraDoc.ok ? [jiraErrorText(jiraDoc.error)] : []),
    ...(monday.error ? [monday.error.text] : []),
    ...(github.error ? [github.error.text] : []),
    ...calendar.errors.map((e) => e.text),
  ];
  const [radarView, setRadarView] = useState<RadarView>("meetings");

  // Log: finished tasks from the dashboard host, stored for the phone.
  const log = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "task_log",
      args: { days: 28 },
      path: "board/log",
      accept: readLog,
      watch: {
        refetchInterval: 10 * 60000,
        cache: { staleTime: 5 * 60000, gcTime: 86400000 },
      },
    },
    "The dashboard host",
  );
  const [logView, setLogView] = useState<LogView>("days");

  // Beam: what waits on the operator, each ask with its client.
  const waiting = useWaiting(runtime);
  const operator = config.operator ?? "you";
  const beamRows = waiting.data
    ? waiting.data.items.map((item) => ({
        item,
        client:
          item.kind === "task" ||
          (item.kind === "atlas" && item.customer && item.customer !== "other")
            ? (item.customer ?? null)
            : askClient(item, config),
      }))
    : waiting.failure
      ? []
      : null;
  const [askSelected, setAskSelected] = useState<string | null>(null);
  const [beamQuery, setBeamQuery] = useState("");
  const [beamShowAnswered, setBeamShowAnswered] = useState(false);
  const lastAnswer = (item: Parameters<typeof askKey>[0]) => {
    const sent = commander.latest(askKey(item) ?? undefined);
    return sent?.action === "answer" ? sent : null;
  };
  /** "Answered" or "Dismissed" once an answer went out, and not for a failed one. */
  const isAnswered = (item: Parameters<typeof askKey>[0]) => {
    const last = lastAnswer(item);
    if (!last || last.state === "failed") return null;
    return last.answer?.choice === DISMISS_CHOICE ? "Dismissed" : "Answered";
  };
  const [section, setSection] = useState<Section>("missions");
  const [railSide, setRailSide] = useState(rememberedRailSide);
  const [focusRing, setFocusRing] = useState(rememberedFocusRing);
  // The Map: Atlas's dataset through the dashboard host, read only while
  // the Map is open, every 15 seconds. Not stored: it is large.
  const mapFeed = useFeed(
    runtime,
    section === "map"
      ? {
          server: "host:dashboard",
          tool: "atlas_map",
          accept: readMap,
          watch: {
            refetchInterval: 15000,
            cache: { staleTime: 10000, gcTime: 600000 },
          },
        }
      : null,
    "The dashboard host",
    section === "map" ? "map" : "",
  );
  // Agents: every agent from Atlas through the dashboard host, stored for the
  // phone. Every 15 seconds while Agents is open, every minute otherwise.
  const agentsFast = section === "agents";
  const agentsFeed = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "agents",
      path: "board/agents",
      accept: readAgents,
      watch: agentsFast
        ? {
            refetchInterval: 15000,
            cache: { staleTime: 10000, gcTime: 86400000 },
          }
        : {
            refetchInterval: 60000,
            cache: { staleTime: 30000, gcTime: 86400000 },
          },
    },
    "The dashboard host",
    agentsFast ? "fast" : "slow",
  );
  // Herdr's terminals on every machine, through the same host, joined to the
  // agents by space name. Herdr's own events come first: herdr_changes
  // answers as soon as a terminal's status changes, and each answer reads
  // the terminals again. The timed read below stays as the backup.
  const [herdrTick, setHerdrTick] = useState(0);
  useEffect(() => {
    let alive = true;
    let seq = -1;
    void (async () => {
      while (alive) {
        try {
          const got = (await runtime.call(
            "host:dashboard",
            "herdr_changes",
            { since: seq, wait: 20 },
            { cache: false },
          )) as { seq?: unknown; following?: unknown } | null;
          if (!alive) return;
          if (typeof got?.seq !== "number" || got.following === false) {
            // No events here: the timed read carries on alone.
            await new Promise((done) => setTimeout(done, 60000));
            continue;
          }
          if (seq !== -1 && got.seq !== seq) setHerdrTick((n) => n + 1);
          seq = got.seq;
        } catch {
          // An older host without herdr_changes, or none reachable.
          await new Promise((done) => setTimeout(done, 60000));
        }
      }
    })();
    return () => {
      alive = false;
    };
  }, [runtime]);
  const herdrFeed = useFeed(
    runtime,
    {
      server: "host:dashboard",
      tool: "herdr_agents",
      path: "board/herdr",
      accept: readHerdr,
      watch: agentsFast
        ? {
            refetchInterval: 15000,
            cache: { staleTime: 2000, gcTime: 86400000 },
          }
        : {
            refetchInterval: 60000,
            cache: { staleTime: 2000, gcTime: 86400000 },
          },
    },
    "The dashboard host",
    `${agentsFast ? "fast" : "slow"}:${herdrTick}`,
  );
  const agentsAll = useMemo(
    () =>
      agentsFeed.data || herdrFeed.data
        ? withHerdr(
            agentsFeed.data?.agents ?? [],
            herdrFeed.data?.terminals ?? [],
          )
        : null,
    [agentsFeed.data, herdrFeed.data],
  );
  // Beam holds every ask in one place: the waiting asks, and each Herdr
  // terminal that waits on the reader, paused on a question or holding
  // after its turn.
  const herdrAsks = useMemo(
    () =>
      (agentsAll ?? []).flatMap((a) =>
        herdrLive(a).flatMap(
          (t): Array<{ item: WaitingItem; client: string | null }> => {
            const client = a.customer === HERDR_SYSTEM ? null : a.customer;
            const holding = herdrDoneAsks(t);
            if (t.status === "blocked") {
              const b = t.blocked;
              return [
                {
                  client,
                  item: {
                    kind: "herdr",
                    id: t.address,
                    worker: a.name,
                    ask: b?.question ?? b?.message ?? "Waiting in its terminal",
                    options: (b?.options ?? []).map((label) => ({ label })),
                    herdr: {
                      address: t.address,
                      mode:
                        b?.kind === "permission" ? "permission" : "question",
                    },
                  },
                },
              ];
            }
            if (!holding) return [];
            return [
              {
                client,
                item: {
                  kind: "herdr",
                  id: t.address,
                  worker: a.name,
                  ask: `${holding.title}: ${holding.items.join(" · ")}`,
                  ...(t.lastSaid?.at ? { since: t.lastSaid.at } : {}),
                  herdr: {
                    address: t.address,
                    mode: "holding",
                    items: holding.items,
                  },
                },
              },
            ];
          },
        ),
      ),
    [agentsAll],
  );
  const beamAll =
    beamRows || herdrAsks.length ? [...(beamRows ?? []), ...herdrAsks] : null;
  const askRow = beamAll?.find((r) => beamKey(r.item) === askSelected) ?? null;
  // The agent list never waits silently either.
  const [agentsLate, setAgentsLate] = useState(false);
  useEffect(() => {
    if (agentsFeed.data || agentsFeed.failure) return;
    const timer = setTimeout(() => setAgentsLate(true), 20000);
    return () => clearTimeout(timer);
  }, [agentsFeed.data, agentsFeed.failure]);
  const [agentSelected, setAgentSelected] = useState<string | null>(null);
  const [showOffline, setShowOffline] = useState(false);
  const [agentPending, setAgentPending] = useState<string | null>(null);
  const [agentResult, setAgentResult] = useState<{
    id: string;
    text: string;
    tone: "ok" | "bad";
  } | null>(null);
  const agentRow = agentsAll?.find((a) => a.id === agentSelected) ?? null;
  // An agent in a Herdr terminal shows its conversation instead of the
  // messages it sent Atlas, read from the terminal it matters most in.
  const threadAddress = agentRow
    ? (herdrLive(agentRow)[0]?.address ?? null)
    : null;
  const inHerdr = threadAddress !== null;
  const threadFeed = useFeed(
    runtime,
    threadAddress
      ? {
          server: "host:dashboard",
          tool: "herdr_thread",
          args: { address: threadAddress, limit: 200 },
          accept: readHerdrThread,
          watch: {
            refetchInterval: 15000,
            cache: { staleTime: 10000, gcTime: 600000 },
          },
        }
      : null,
    "The dashboard host",
    threadAddress ?? "",
  );
  // The selected agent's messages: its questions and reports, live only.
  const agentFeed = useFeed(
    runtime,
    agentSelected && !inHerdr
      ? {
          server: "host:dashboard",
          tool: "agent_feed",
          args: { agentId: agentSelected },
          accept: readAgentFeed,
          watch: {
            refetchInterval: 15000,
            cache: { staleTime: 10000, gcTime: 600000 },
          },
        }
      : null,
    "The dashboard host",
    agentSelected ?? "",
  );
  const agentFeedNote =
    agentFeed.error?.text ??
    (agentFeed.failure && !agentFeed.data
      ? "Messages come from the dashboard server on your Mac, and this device can't reach it."
      : null);
  const [showClosed, setShowClosedState] = useState(() => readFlag(CLOSED_KEY));
  const setShowClosed = (show: boolean) => {
    setShowClosedState(show);
    keepFlag(CLOSED_KEY, show);
  };
  const [hideIdle, setHideIdleState] = useState(() => readFlag(HIDE_IDLE_KEY));
  const setHideIdle = (hide: boolean) => {
    setHideIdleState(hide);
    keepFlag(HIDE_IDLE_KEY, hide);
  };
  const [agentsFolded, setAgentsFolded] = useState<ReadonlySet<string>>(
    new Set(),
  );
  const tellAgent = (
    agent: AgentRecord,
    args: { text?: string; nudge?: boolean },
  ) => {
    if (!agent.clientId) {
      setAgentResult({
        id: agent.id,
        tone: "bad",
        text: "This agent has no client to message through.",
      });
      return;
    }
    setAgentResult(null);
    setAgentPending(agent.id);
    runtime
      .call(
        "host:dashboard",
        "agent_message",
        { to: agent.name, clientId: agent.clientId, ...args },
        { cache: false },
      )
      .then(() =>
        setAgentResult({
          id: agent.id,
          tone: "ok",
          text: args.nudge ? `Nudged ${agent.name}.` : `Sent to ${agent.name}.`,
        }),
      )
      .catch((err: { message?: string }) =>
        setAgentResult({
          id: agent.id,
          tone: "bad",
          text: `Not sent: ${(err?.message || "the dashboard host refused it").replace(/[.\s]+$/, "")}.`,
        }),
      )
      .finally(() => setAgentPending(null));
  };
  /** The agent a task's claim names: by id, by name, or as a docked session. */
  const agentFor = (claim: string | undefined) => {
    if (!claim) return null;
    const key = claim.trim().toLowerCase();
    const slug = key.replace(/[^a-z0-9]+/g, "-");
    return (
      agentsAll?.find(
        (a) =>
          a.id === key ||
          a.id === slug ||
          a.id === `session-${slug}` ||
          a.name.trim().toLowerCase() === key,
      ) ?? null
    );
  };
  const agentTask = (ref: string) =>
    items.find((t) => t.ref === ref && !t.meeting) ?? null;
  const openAgentTask = (ref: string) => {
    const t = agentTask(ref);
    if (!t) return;
    setRange(
      t.band === "tomorrow"
        ? "tomorrow"
        : t.band === "today"
          ? "today"
          : "backlog",
    );
    setSection("missions");
    setSelected(taskKey(t));
    setAgentSelected(null);
  };
  const [askPending, setAskPending] = useState<string | null>(null);
  const [askFailed, setAskFailed] = useState<string | null>(null);
  const answerAsk = (
    item: Parameters<typeof askKey>[0],
    answer: Parameters<typeof commander.answer>[1],
  ) => {
    const key = beamKey(item);
    setAskFailed(null);
    setAskPending(key);
    // A Herdr ask is answered in its terminal: a question in its prompt, a
    // holding agent with a new message.
    if (item.kind === "herdr" && item.herdr) {
      const { address, mode } = item.herdr;
      const words = answer.text?.trim();
      const call =
        mode === "question"
          ? runtime.call(
              "host:dashboard",
              "herdr_answer",
              {
                address,
                question: item.ask ?? "",
                ...(answer.choice
                  ? { choice: answer.choice }
                  : { text: words ?? "" }),
              },
              { cache: false },
            )
          : runtime.call(
              "host:dashboard",
              "herdr_send",
              {
                address,
                text: [answer.choice, words].filter(Boolean).join("\n\n"),
              },
              { cache: false },
            );
      call
        .then(() => {
          setAskPending(null);
          setAskSelected((open) => (open === key ? null : open));
          setHerdrTick((n) => n + 1);
        })
        .catch((err: { message?: string }) => {
          setAskPending(null);
          setAskFailed(
            `Not sent: ${(err?.message || "the dashboard host refused it").replace(/[.\s]+$/, "")}.`,
          );
        });
      return;
    }
    commander
      .answer(item, answer)
      .then((ok) => {
        setAskPending(null);
        // Once Commander has it, the list comes back; nothing moves before.
        if (ok) setAskSelected((open) => (open === key ? null : open));
        else
          setAskFailed(
            commander.error ?? "The answer was not sent. Try again.",
          );
      })
      .catch(() => {
        setAskPending(null);
        setAskFailed("The answer was not sent. Try again.");
      });
  };
  // The log never waits silently: after 20 seconds without an answer, it says so.
  const [logLate, setLogLate] = useState(false);
  useEffect(() => {
    if (log.data || log.failure) return;
    const timer = setTimeout(() => setLogLate(true), 20000);
    return () => clearTimeout(timer);
  }, [log.data, log.failure]);
  const [showTracked, setShowTracked] = useState(false);
  const ticketRef = (t: RadarTicket) => `${t.system}:${t.key}`;

  const [range, setRange] = useState<Range>("today");
  const [view, setView] = useState<MissionsView>("list");
  const [scope, setScope] = useState<string | null>(readScope);
  const [picking, setPicking] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<MissionsFilter>({
    done: false,
    waiting: false,
  });
  const [folded, setFolded] = useState<ReadonlySet<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [shield, setShield] = useState<ShieldRow | null>(null);

  const names = useMemo(
    () => new Map(config.clients.map((c) => [c.key, c.name])),
    [config],
  );
  const systemName = (key: string) => names.get(key) ?? key;
  const task = items.find((t) => taskKey(t) === selected) ?? null;
  const details = useDetails(runtime, task, detailsIndex?.items ?? {});
  const pulls = usePullRequests(runtime, task);
  const relay = relayStateOf(worklist.liveAt, Object.values(commander.records));

  const copyReference = async (t: WorkItem) => {
    const text = referenceText(t.title, t.key);
    // A copy that works says nothing; only a failed one needs the reader.
    setNote(
      (await copyText(text))
        ? null
        : "Could not copy to the clipboard in this view.",
    );
  };
  const fromDatabase = (t: WorkItem) => String(t.ref ?? "").startsWith("db:");
  const actionsFor = (t: WorkItem): MenuItem[] => {
    if (t.done || !t.ref) return [];
    const open = Boolean(commander.open(t.ref));
    return [
      { label: "Copy reference", onSelect: () => void copyReference(t) },
      {
        label: "Done",
        divider: true,
        onSelect: () => void actions.act(t, "task_done"),
      },
      ...(fromDatabase(t)
        ? movesFor(range).map((to) => ({
            label: `Move to ${rangeWord(to)}`,
            onSelect: () => void actions.act(t, "task_move", { to }),
          }))
        : []),
      {
        label: "Status",
        divider: true,
        disabled: open,
        hint: open ? PENDING_NOTE : undefined,
        onSelect: () => void commander.send(t, "status"),
      },
      {
        label: "Execute",
        disabled: open,
        hint: open ? PENDING_NOTE : undefined,
        onSelect: () => void commander.send(t, "execute"),
      },
    ];
  };
  const actionsFooterFor = (t: WorkItem) =>
    commander.open(t.ref)
      ? `${PENDING_NOTE}.`
      : relay.kind === "live"
        ? undefined
        : "The relay is not live, so changes wait for the Mac mini.";

  const database = worklist.doc?.database;
  const integrations: IntegrationInput[] = [
    {
      id: "tasks",
      name: "Task database",
      syncedAt: worklist.doc?.syncedAt ?? null,
      error:
        database && database.ok === false
          ? (database.error ?? "The task database did not answer")
          : null,
    },
    { id: "jira", name: "Jira", syncedAt: jiraSynced ?? null },
    { id: "calendar", name: "Calendars", syncedAt: eventsSynced ?? null },
    {
      id: "hosts",
      name: "Host statistics",
      syncedAt:
        hosts.data?.hosts
          .map((h) => h.lastSeen ?? "")
          .sort()
          .at(-1) || null,
      error: hosts.error?.tone === "err" ? hosts.error.text : null,
    },
  ];
  const storedAt = hosts.data?.storedAt ? new Date(hosts.data.storedAt) : null;
  const shieldData = {
    hosts: hosts.data?.hosts ?? null,
    hostsLive: hosts.live,
    hostsStoredAt: storedAt,
    relay,
    integrations,
    network: network.data,
    now,
  };

  const latest = task ? commander.latest(task.ref) : null;
  const requestLine = latest
    ? [latest.summary ?? `${latest.action} ${latest.state}`, latest.worker]
        .filter(Boolean)
        .join(" · ")
    : null;

  const list =
    section === "shields" ? (
      <ShieldsList
        {...shieldData}
        selectedId={shield?.id ?? null}
        onSelect={setShield}
      />
    ) : section === "missions" ? (
      <>
        {actions.error ? (
          <p className="console-request" role="alert">
            {actions.error}
          </p>
        ) : null}
        {note ? (
          <p className="console-request" role="status">
            {note}
          </p>
        ) : null}
        {worklist.pending ? (
          <p className="console-empty">Reading the worklist…</p>
        ) : (
          <MissionsList
            items={items}
            today={today}
            tomorrow={tomorrow}
            range={range}
            view={view}
            scope={scope}
            query={query}
            filter={filter}
            folded={folded}
            selectedKey={selected}
            systemName={systemName}
            mondayPrefix={
              config.trackers.find((t) => t.monday)?.monday?.keyPrefix
            }
            actionsFor={actionsFor}
            actionsFooterFor={actionsFooterFor}
            onRangeChange={(next) => {
              setRange(next);
              setSelected(null);
            }}
            onViewChange={setView}
            onScope={() => setPicking(true)}
            triage={triageState}
            onTriage={() => {
              if (triageState === "ready") {
                setTriageFailed(null);
                setSelected(null);
                setTriageOpen(true);
              } else if (triageState === "send")
                void commander.triage(ungradedTasks.length);
            }}
            onSelect={(t) => {
              setTriageOpen(false);
              setSelected(taskKey(t));
              setNote(null);
            }}
            onQuery={setQuery}
            onFilter={setFilter}
            onFold={setFolded}
          />
        )}
      </>
    ) : section === "agents" ? (
      <AgentsList
        agents={agentsAll ?? (agentsFeed.failure || agentsLate ? [] : null)}
        notes={[
          feedNote(agentsFeed, agentsLate, "the agent list"),
          herdrFeed.error && !herdrFeed.data
            ? `Herdr's terminals are not shown: ${herdrFeed.error.text}`
            : null,
        ].filter((n): n is string => Boolean(n))}
        systemName={systemName}
        scope={scope}
        onScope={() => setPicking(true)}
        selectedId={agentSelected}
        onSelect={(a) => {
          setAgentResult(null);
          setAgentSelected(a.id);
        }}
        showOffline={showOffline}
        onShowOffline={setShowOffline}
        hideIdle={hideIdle}
        onHideIdle={setHideIdle}
        clientOrder={[...config.clients.map((c) => c.key), HERDR_SYSTEM]}
        folded={agentsFolded}
        onFold={setAgentsFolded}
        onMessage={(a) => {
          setAgentResult(null);
          setAgentSelected(a.id);
        }}
        onNudge={(a) => tellAgent(a, { nudge: true })}
        openTask={(a) => {
          const ref = a.refs?.find((r) => agentTask(r));
          return ref ? () => openAgentTask(ref) : null;
        }}
        pendingId={agentPending}
        now={now}
      />
    ) : section === "beam" ? (
      <BeamList
        rows={beamAll}
        notes={[
          ...(waiting.error ? [waiting.error.text] : []),
          ...(waiting.data?.errors ?? []).map((e) => `Not read: ${e}`),
        ]}
        operator={operator}
        systemName={systemName}
        clientOrder={config.clients.map((c) => c.key)}
        scope={scope}
        onScope={() => setPicking(true)}
        selectedKey={askSelected}
        onSelect={(item) => {
          setAskFailed(null);
          setAskSelected(beamKey(item));
        }}
        answered={isAnswered}
        query={beamQuery}
        onQuery={setBeamQuery}
        showAnswered={beamShowAnswered}
        onShowAnswered={setBeamShowAnswered}
        now={now}
      />
    ) : section === "log" ? (
      <LogList
        view={logView}
        onViewChange={setLogView}
        items={log.data?.items ?? (log.failure || logLate ? [] : null)}
        note={feedNote(log, logLate, "the log")}
        copyFrom={
          !log.live && log.data?.fetchedAt
            ? formatAgo(new Date(log.data.fetchedAt), now)
            : null
        }
        systemName={systemName}
        scope={scope}
        onScope={() => setPicking(true)}
        mondayPrefix={config.trackers.find((t) => t.monday)?.monday?.keyPrefix}
        now={now}
      />
    ) : section === "radar" ? (
      <RadarList
        view={radarView}
        onViewChange={setRadarView}
        tickets={tickets}
        days={calendar.events ? agendaDays(calendar.events, now) : null}
        notes={radarNotes}
        clientOrder={config.clients.map((c) => c.key)}
        systemName={systemName}
        scope={scope}
        onScope={() => setPicking(true)}
        showTracked={showTracked}
        onShowTracked={setShowTracked}
        planning={(t) =>
          commander.open(ticketRef(t)) ? "Commander is planning this" : null
        }
        onPlan={(t) =>
          void commander.planTracker({
            system: t.system,
            key: t.key,
            title: t.title,
            customer: t.client,
            url: t.url,
            status: t.status,
            priority: t.priority,
          })
        }
        onOpenTask={(t) => {
          if (!t.task) return;
          const band = t.task.band;
          setRange(
            band === "tomorrow"
              ? "tomorrow"
              : band === "today"
                ? "today"
                : "backlog",
          );
          setSection("missions");
          setSelected(taskKey(t.task));
        }}
      />
    ) : section === "map" ? (
      <MapView
        dataset={mapFeed.data?.dataset ?? null}
        note={
          mapFeed.error?.text ??
          (mapFeed.failure && !mapFeed.data
            ? "The map comes from the dashboard server on your Mac, and this device can't reach it."
            : null)
        }
        systemOf={(clientId) => mapFeed.data?.systems?.[clientId] ?? null}
        scope={scope}
        systemName={systemName}
        onScope={setScope}
        onOpenAgent={(id) => {
          setSection("agents");
          setAgentResult(null);
          setAgentSelected(id);
        }}
        onOpenTask={(ref) => openAgentTask(ref)}
      />
    ) : (
      <>
        <SectionHeading title={sectionNames[section]} />
        <p className="console-empty">
          {sectionPurposes[section]}. Not built yet in this page; the sidebar
          still has it.
        </p>
      </>
    );

  return (
    <ConsoleFrame
      railSide={railSide}
      focusRing={focusRing}
      wide={section === "map"}
      fleets={[]}
      fleetId=""
      score={null}
      relay={relay}
      section={section}
      counts={{
        shields: shieldAlerts(shieldRows(shieldData)),
        beam: (beamAll ?? []).filter((r) => !isAnswered(r.item)).length,
      }}
      settingsOpen={settingsOpen}
      settings={
        <ConsoleSettings
          railSide={railSide}
          onRailSide={(side) => {
            setRailSide(side);
            rememberRailSide(side);
          }}
          focusRing={focusRing}
          onFocusRing={(ring) => {
            setFocusRing(ring);
            rememberFocusRing(ring);
          }}
          sound={prefs.sound}
          onSound={prefs.setSound}
          onPreview={prefs.preview}
          sync={syncLabel(
            {
              liveAt: worklist.liveAt,
              syncedAt: worklist.doc?.syncedAt ?? null,
            },
            now,
          )}
        />
      }
      list={list}
      detail={
        section === "missions" && triageOpen && triageRows.length ? (
          <TriagePanel
            key={triageRequest?.id}
            rows={triageRows}
            systemName={systemName}
            onSave={saveTriage}
            onCancel={() => setTriageOpen(false)}
            saving={triageSaving}
            failed={triageFailed}
          />
        ) : section === "shields" && shield ? (
          <ShieldDetail
            row={
              shieldRows(shieldData).find((r) => r.id === shield.id) ?? shield
            }
            host={hosts.data?.hosts.find((h) => `host:${h.host}` === shield.id)}
            network={networkFor(network.data, shield.name)}
            hostsLive={hosts.live}
            hostsStoredAt={storedAt}
            relay={relay}
            liveAt={worklist.liveAt}
            syncedAt={worklist.doc?.syncedAt ?? null}
            integration={integrations.find(
              (i) => `integration:${i.id}` === shield.id,
            )}
            now={now}
          />
        ) : section === "agents" && agentRow ? (
          <AgentDetail
            key={agentRow.id}
            agent={agentRow}
            systemName={systemName}
            taskFor={agentTask}
            taskActions={actionsFor}
            taskActionsFooter={actionsFooterFor}
            mondayPrefix={
              config.trackers.find((t) => t.monday)?.monday?.keyPrefix
            }
            onOpenTask={openAgentTask}
            onMessage={(text) => tellAgent(agentRow, { text })}
            onNudge={() => tellAgent(agentRow, { nudge: true })}
            pending={agentPending === agentRow.id}
            result={agentResult?.id === agentRow.id ? agentResult : null}
            feed={
              inHerdr
                ? []
                : agentFeed.data?.agentId === agentRow.id
                  ? agentFeed.data.items
                  : agentFeed.failure
                    ? []
                    : null
            }
            feedNote={agentFeedNote}
            showClosed={showClosed}
            onShowClosed={setShowClosed}
            thread={
              threadFeed.data?.address === threadAddress
                ? threadFeed.data.entries
                : threadFeed.failure
                  ? []
                  : null
            }
            threadNote={
              threadFeed.error?.text ??
              (threadFeed.failure && !threadFeed.data
                ? "The conversation comes from the dashboard server on your Mac, and this device can't reach it."
                : null)
            }
            onOpenQuestion={(id) => {
              setSection("beam");
              setAskFailed(null);
              setAskSelected(`ask:atlas:${id}`);
            }}
            now={now}
          />
        ) : section === "beam" && askRow ? (
          <BeamDetail
            key={beamKey(askRow.item)}
            item={askRow.item}
            clientName={askRow.client ? systemName(askRow.client) : "Other"}
            operator={operator}
            pending={askPending === beamKey(askRow.item)}
            failed={askFailed}
            onSend={(answer) => answerAsk(askRow.item, answer)}
            {...(askRow.item.kind === "herdr"
              ? {}
              : {
                  onDismiss: () =>
                    answerAsk(askRow.item, { choice: DISMISS_CHOICE }),
                })}
            onCopy={() => void copyText(askReference(askRow.item, operator))}
            {...(askRow.item.kind === "task" && askRow.item.ref
              ? {
                  onOpenTask: () => {
                    setSection("missions");
                    setSelected(askRow.item.ref!);
                    setAskSelected(null);
                  },
                }
              : {})}
            now={now}
          />
        ) : task && section === "missions" ? (
          <TaskDetail
            task={task}
            systemName={systemName(task.customer)}
            details={details}
            pulls={pulls.doc}
            pullsCopy={pulls.copy}
            pullsLoading={pulls.loading}
            mondayPrefix={
              config.trackers.find((t) => t.monday)?.monday?.keyPrefix
            }
            jiraStatuses={jira}
            request={requestLine}
            commanderBusy={commander.open(task.ref) ? PENDING_NOTE : null}
            moves={fromDatabase(task) ? movesFor(range) : []}
            now={now}
            onDone={(t) => void actions.act(t, "task_done")}
            onState={(t, state) =>
              // Done keeps the done tool, which every host and the phone inbox know.
              state === "done"
                ? actions.save(t, "task_done")
                : actions.save(t, "task_state", { state })
            }
            onAssess={(t, change) => actions.save(t, "task_assess", change)}
            onMove={(t, to) => void actions.act(t, "task_move", { to })}
            onStatus={(t) => void commander.send(t, "status")}
            onExecute={(t) => void commander.send(t, "execute")}
            onPlan={(t) => void commander.plan(t)}
            onCopyReference={(t) => void copyReference(t)}
            {...(() => {
              const agent = agentFor(task.claimedBy);
              return agent
                ? {
                    agentName: agent.name,
                    onOpenAgent: () => {
                      setSection("agents");
                      setSelected(null);
                      setAgentSelected(agent.id);
                    },
                  }
                : {};
            })()}
          />
        ) : null
      }
      overlay={
        picking ? (
          <ScopeSheet
            {...scopeChoices(items, config.clients, range, today, tomorrow)}
            scope={scope}
            onPick={(next) => {
              setScope(next);
              keepScope(next);
              setSelected(null);
              setPicking(false);
            }}
            onCancel={() => setPicking(false)}
          />
        ) : null
      }
      onFleetChange={() => {}}
      onSelectSection={(next) => {
        setSection(next);
        setSelected(null);
        setShield(null);
        setAskSelected(null);
        setAgentSelected(null);
        setSettingsOpen(false);
      }}
      onBack={() => {
        setTriageOpen(false);
        setSelected(null);
        setShield(null);
        setAskSelected(null);
        setAgentSelected(null);
      }}
      onSettings={() => setSettingsOpen((open) => !open)}
      soundOn={prefs.sound.enabled}
      onSound={() =>
        prefs.setSound({ ...prefs.sound, enabled: !prefs.sound.enabled })
      }
    />
  );
}
